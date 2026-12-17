/**
 * Thông tin bệnh viện (v3 pha 6b): một dòng hospital_profile + bản dịch theo ngôn ngữ. Thay cho danh sách phòng khám.
 *   getHospital(lang)       -> nội dung giới thiệu + danh sách bác sĩ (trang /hospital của bệnh nhân)
 *   getHospitalPortal(lang) -> toàn bộ dữ liệu động trang Tại viện (/medical-facility) từ DB
 *   saveHospital(input)     -> tạo hoặc cập nhật (upsert) nội dung một ngôn ngữ (màn quản trị)
 */
const db = require("../models");
const { imageOut, upsertTranslation, defined } = require("../utils/contentHelpers");

const LANGS = ["vi", "en"];
const MAX = { name: 255, address: 255, phoneNumber: 32 };

const parseJsonSafe = (raw, fallback = null) => {
  if (!raw) return fallback;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
};

const pickLangRow = (rows, lang) =>
  rows.find((x) => x.lang === lang) ||
  rows.find((x) => x.lang === "vi") ||
  rows[0] ||
  null;

const formatSlotTime = (t) => (t ? String(t).slice(0, 5) : "");

const shape = (hospital, t, doctors) => ({
  image: hospital ? imageOut(hospital.image) : null,
  phoneNumber: hospital ? hospital.phoneNumber ?? null : null,
  lang: t ? t.lang : null,
  name: t ? t.name ?? null : null,
  address: t ? t.address ?? null : null,
  description: t ? t.description ?? null : null,
  contentHTML: t ? t.contentHtml ?? null : null,
  contentMarkdown: t ? t.contentMarkdown ?? null : null,
  doctors,
});

const getHospital = async (lang) => {
  lang = LANGS.includes(lang) ? lang : "vi";
  const hospital = await db.HospitalProfile.findOne({ where: { id: 1 }, attributes: ["id", "image", "phoneNumber"] });
  if (!hospital) return { errCode: 2, errMessage: "Chưa có thông tin bệnh viện" };
  // Bản dịch theo ngôn ngữ yêu cầu; thiếu thì dùng bản tiếng Việt để trang không trống
  const translations = await db.HospitalProfileTranslation.findAll({ where: { hospitalId: 1 } });
  const t = pickLangRow(translations, lang);
  const profiles = await db.DoctorProfile.findAll({ attributes: ["doctorId", "provinceId"], order: [["doctorId", "ASC"]] });
  return { errCode: 0, errMessage: "ok", data: shape(hospital, t, profiles.map((p) => ({ doctorId: p.doctorId, provinceId: p.provinceId }))) };
};

const getHospitalPortal = async (lang) => {
  lang = LANGS.includes(lang) ? lang : "vi";

  const [
    hospital,
    hospitalTranslations,
    specialties,
    specialtyTranslations,
    rooms,
    doctorProfiles,
    packages,
    packageTranslations,
    guideItems,
    guideTranslations,
    timeSlots,
  ] = await Promise.all([
    db.HospitalProfile.findOne({ where: { id: 1 }, attributes: ["id", "image", "phoneNumber"] }),
    db.HospitalProfileTranslation.findAll({ where: { hospitalId: 1 } }),
    db.Specialty.findAll({ where: { isActive: true }, order: [["sortOrder", "ASC"], ["id", "ASC"]] }),
    db.Specialty_Translation.findAll({ attributes: ["specialtyId", "lang", "name", "description"] }),
    db.Room.findAll({ where: { isActive: true }, order: [["floor", "ASC"], ["code", "ASC"]] }),
    db.DoctorProfile.findAll({
      attributes: ["doctorId", "specialtyId", "yearsOfExperience", "bookingCount"],
      include: [
        {
          model: db.User,
          as: "doctorData",
          where: { isActive: true },
          attributes: ["id", "firstName", "lastName", "positionId"],
          include: [
            {
              model: db.AllCode,
              as: "positionData",
              attributes: ["valueVi", "valueEn"],
              required: false,
            },
          ],
        },
      ],
      order: [["yearsOfExperience", "DESC"], ["doctorId", "ASC"]],
      raw: false,
    }),
    db.Package.findAll({
      where: { isActive: true },
      order: [["isFeatured", "DESC"], ["id", "ASC"]],
    }),
    db.PackageTranslation.findAll(),
    db.HospitalGuideItem.findAll({
      where: { isActive: true },
      order: [["sortOrder", "ASC"], ["id", "ASC"]],
    }),
    db.HospitalGuideTranslation.findAll(),
    db.TimeSlot.findAll({ order: [["sortOrder", "ASC"]] }),
  ]);

  const hospitalTr = pickLangRow(hospitalTranslations, lang);
  const hospitalInfo = {
    image: hospital ? imageOut(hospital.image) : null,
    phoneNumber: hospital ? hospital.phoneNumber ?? null : null,
    name: hospitalTr ? hospitalTr.name ?? null : null,
    address: hospitalTr ? hospitalTr.address ?? null : null,
    description: hospitalTr ? hospitalTr.description ?? null : null,
  };

  // Nhóm bản dịch chuyên khoa, phòng và bác sĩ theo specialtyId
  const spTrMap = new Map();
  for (const tr of specialtyTranslations) {
    const key = String(tr.specialtyId);
    if (!spTrMap.has(key)) spTrMap.set(key, []);
    spTrMap.get(key).push(tr);
  }

  const roomsBySp = new Map();
  const roomsByFloor = new Map();
  for (const r of rooms) {
    const spKey = String(r.specialtyId);
    if (!roomsBySp.has(spKey)) roomsBySp.set(spKey, []);
    roomsBySp.get(spKey).push({ id: r.id, code: r.code, name: r.name, floor: r.floor });

    const flKey = String(r.floor || "").trim();
    if (flKey) {
      if (!roomsByFloor.has(flKey)) roomsByFloor.set(flKey, []);
      roomsByFloor.get(flKey).push({ id: r.id, code: r.code, name: r.name, floor: r.floor });
    }
  }

  const doctorsBySp = new Map();
  let activeDoctorCount = 0;
  for (const dpRaw of doctorProfiles) {
    const dp = dpRaw.get({ plain: true });
    if (!dp.doctorData) continue;
    activeDoctorCount += 1;
    const pos = dp.doctorData.positionData
      ? lang === "en"
        ? dp.doctorData.positionData.valueEn
        : dp.doctorData.positionData.valueVi
      : "";
    const fullName = `${pos ? `${pos} ` : ""}${dp.doctorData.firstName || ""} ${dp.doctorData.lastName || ""}`.trim();
    const spKey = String(dp.specialtyId);
    if (!doctorsBySp.has(spKey)) doctorsBySp.set(spKey, []);
    doctorsBySp.get(spKey).push({
      id: dp.doctorData.id,
      fullName,
      position: pos || null,
      yearsOfExperience: dp.yearsOfExperience || 0,
    });
  }

  const departments = specialties.map((s) => {
    const key = String(s.id);
    const tr = pickLangRow(spTrMap.get(key) || [], lang);
    const spRooms = roomsBySp.get(key) || [];
    const spDoctors = doctorsBySp.get(key) || [];
    return {
      id: s.id,
      name: tr ? tr.name : "",
      description: tr ? tr.description || "" : "",
      image: imageOut(s.image),
      rooms: spRooms,
      doctors: spDoctors,
      headDoctor: spDoctors.length ? spDoctors[0].fullName : null,
      headDoctorId: spDoctors.length ? spDoctors[0].id : null,
      doctorCount: spDoctors.length,
    };
  });

  // Gói khám kèm bản dịch vi/en
  const pkgTrMap = new Map();
  for (const tr of packageTranslations) {
    const key = String(tr.packageId);
    if (!pkgTrMap.has(key)) pkgTrMap.set(key, []);
    pkgTrMap.get(key).push(tr);
  }

  const formattedPackages = packages.map((pkg) => {
    const tr = pickLangRow(pkgTrMap.get(String(pkg.id)) || [], lang);
    const features = parseJsonSafe(
      tr && tr.includedServices ? tr.includedServices : pkg.includedServices,
      []
    );
    return {
      id: pkg.id,
      specialtyId: pkg.specialtyId,
      facilityId: pkg.facilityId,
      name: tr && tr.name ? tr.name : pkg.name,
      badge: tr && tr.badge ? tr.badge : pkg.category || null,
      badgeColor: pkg.badgeColor || "#0284c7",
      description: tr && tr.description ? tr.description : pkg.description || "",
      price: Number(pkg.price || 0),
      originalPrice: pkg.originalPrice != null ? Number(pkg.originalPrice) : null,
      category: pkg.category || null,
      duration: pkg.duration || null,
      itemsSummary: tr && tr.itemsSummary ? tr.itemsSummary : null,
      features: Array.isArray(features) ? features : [],
      notes: tr && tr.notes ? tr.notes : pkg.notes || null,
    };
  });

  // Các mục hướng dẫn bệnh viện (quy trình, BHYT, bảng giá, sơ đồ tầng, chỉ dẫn)
  const guideTrMap = new Map();
  for (const tr of guideTranslations) {
    const key = String(tr.itemId);
    if (!guideTrMap.has(key)) guideTrMap.set(key, []);
    guideTrMap.get(key).push(tr);
  }

  const processSteps = [];
  const insurancePolicies = [];
  const pricingItems = [];
  const floors = [];
  let directions = null;

  for (const item of guideItems) {
    const tr = pickLangRow(guideTrMap.get(String(item.id)) || [], lang);
    if (!tr) continue;
    const extra = parseJsonSafe(tr.extraJson, {}) || {};
    if (item.sectionType === "process") {
      processSteps.push({
        key: item.itemKey,
        badge: tr.badge || String(item.sortOrder),
        icon: item.icon || "fa-check-circle",
        title: tr.title,
        description: tr.description || "",
      });
    } else if (item.sectionType === "insurance") {
      insurancePolicies.push({
        key: item.itemKey,
        icon: item.icon || "fa-shield",
        color: item.color || "bg-green",
        title: tr.title,
        bullets: Array.isArray(extra.bullets) ? extra.bullets : [],
      });
    } else if (item.sectionType === "pricing") {
      pricingItems.push({
        key: item.itemKey,
        service: tr.title,
        bhytRate: extra.bhytRate || "",
        serviceRate: extra.serviceRate || "",
        note: extra.note || "",
      });
    } else if (item.sectionType === "floor") {
      const floorCode = extra.floorCode ? String(extra.floorCode) : "";
      floors.push({
        key: item.itemKey,
        badge: tr.badge || "",
        icon: item.icon || "fa-building-o",
        color: item.color || "#0284c7",
        name: tr.title,
        description: tr.description || "",
        floorCode,
        rooms: floorCode ? roomsByFloor.get(floorCode) || [] : [],
      });
    } else if (item.sectionType === "direction" && !directions) {
      directions = {
        key: item.itemKey,
        title: tr.title,
        address: extra.address || hospitalInfo.address || "",
        parking: extra.parking || "",
        busRoutes: extra.busRoutes || "",
        calloutTitle: extra.calloutTitle || "",
        calloutDesc: extra.calloutDesc || "",
        hotline: extra.hotline || hospitalInfo.phoneNumber || "",
      };
    }
  }

  const formattedSlots = timeSlots.map((s) => ({
    key: s.code,
    label: `${formatSlotTime(s.startTime)} - ${formatSlotTime(s.endTime)}`,
    shift: s.shift,
  }));

  return {
    errCode: 0,
    errMessage: "ok",
    data: {
      lang,
      hospital: hospitalInfo,
      stats: {
        departmentsCount: departments.length,
        doctorsCount: activeDoctorCount,
        roomsCount: rooms.length,
        packagesCount: formattedPackages.length,
      },
      departments,
      packages: formattedPackages,
      processSteps,
      insurancePolicies,
      pricingItems,
      floors,
      directions,
      timeSlots: formattedSlots,
    },
  };
};

const saveHospital = async (input = {}) => {
  if (!LANGS.includes(input.lang)) return { errCode: 1, errMessage: "Thiếu hoặc sai ngôn ngữ (vi/en)" };
  if (!input.name || !String(input.name).trim()) return { errCode: 1, errMessage: "Thiếu tên bệnh viện" };
  for (const f of Object.keys(MAX)) {
    if (input[f] != null && String(input[f]).length > MAX[f]) return { errCode: 1, errMessage: `${f} quá dài (tối đa ${MAX[f]} ký tự)` };
  }
  const t = await db.sequelize.transaction();
  try {
    let hospital = await db.HospitalProfile.findOne({ where: { id: 1 }, raw: false, transaction: t });
    const base = defined({ image: input.imageBase64 || undefined, phoneNumber: input.phoneNumber });
    if (!hospital) hospital = await db.HospitalProfile.create({ id: 1, isActive: true, ...base }, { transaction: t });
    else if (Object.keys(base).length) await hospital.update(base, { transaction: t });
    await upsertTranslation(
      db.HospitalProfileTranslation, "hospitalId", 1, input.lang,
      defined({ name: String(input.name).trim(), address: input.address, description: input.description, contentHtml: input.contentHTML, contentMarkdown: input.contentMarkdown }),
      t
    );
    await t.commit();
    return { errCode: 0, errMessage: "Đã lưu thông tin bệnh viện" };
  } catch (e) {
    await t.rollback().catch(() => {});
    throw e;
  }
};

module.exports = { getHospital, getHospitalPortal, saveHospital };
