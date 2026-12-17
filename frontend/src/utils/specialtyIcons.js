import generalIcon from "../assets/images/specialties-3d/general.png";
import cardiologyIcon from "../assets/images/specialties-3d/cardiology.png";
import pediatricsIcon from "../assets/images/specialties-3d/pediatrics.png";
import gastroIcon from "../assets/images/specialties-3d/gastro.png";
import orthopedicsIcon from "../assets/images/specialties-3d/orthopedics.png";
import entIcon from "../assets/images/specialties-3d/ent.png";
import ophthalmologyIcon from "../assets/images/specialties-3d/ophthalmology.png";
import neurologyIcon from "../assets/images/specialties-3d/neurology.png";
import pulmonologyIcon from "../assets/images/specialties-3d/pulmonology.png";
import obgynIcon from "../assets/images/specialties-3d/obgyn.png";

import generalPhoto from "../assets/images/departments/general.jpg";
import cardiologyPhoto from "../assets/images/departments/cardiology.jpg";
import pediatricsPhoto from "../assets/images/departments/pediatrics.jpg";
import gastroPhoto from "../assets/images/departments/gastro.jpg";
import orthopedicsPhoto from "../assets/images/departments/orthopedics.jpg";
import entPhoto from "../assets/images/departments/ent.jpg";
import ophthalmologyPhoto from "../assets/images/departments/ophthalmology.jpg";
import neurologyPhoto from "../assets/images/departments/neurology.jpg";
import pulmonologyPhoto from "../assets/images/departments/pulmonology.jpg";
import obgynPhoto from "../assets/images/departments/obgyn.jpg";

const normalizeKey = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

const resolveDepartmentKey = (name = "") => {
  const n = normalizeKey(name);
  if (n.includes("tim mach") || n.includes("cardio")) return "cardiology";
  if (n.includes("nhi") || n.includes("pediatric")) return "pediatrics";
  if (n.includes("tieu hoa") || n.includes("gan mat") || n.includes("gastro")) {
    return "gastro";
  }
  if (
    n.includes("xuong") ||
    n.includes("cot song") ||
    n.includes("orthopedic") ||
    n.includes("spine")
  ) {
    return "orthopedics";
  }
  if (n.includes("tai mui hong") || n.includes("ent") || n.includes("ear")) {
    return "ent";
  }
  if (
    n.includes("mat") ||
    n.includes("khuc xa") ||
    n.includes("ophthalm") ||
    n.includes("eye")
  ) {
    return "ophthalmology";
  }
  if (
    n.includes("than kinh") ||
    n.includes("dot quy") ||
    n.includes("neuro") ||
    n.includes("stroke")
  ) {
    return "neurology";
  }
  if (
    n.includes("ho hap") ||
    n.includes("phoi") ||
    n.includes("pulmo") ||
    n.includes("respiratory")
  ) {
    return "pulmonology";
  }
  if (
    n.includes("san") ||
    n.includes("phu khoa") ||
    n.includes("obstetric") ||
    n.includes("gynecol")
  ) {
    return "obgyn";
  }
  return "general";
};

const SPECIALTY_3D_ICONS = {
  general: generalIcon,
  cardiology: cardiologyIcon,
  pediatrics: pediatricsIcon,
  gastro: gastroIcon,
  orthopedics: orthopedicsIcon,
  ent: entIcon,
  ophthalmology: ophthalmologyIcon,
  neurology: neurologyIcon,
  pulmonology: pulmonologyIcon,
  obgyn: obgynIcon,
};

const DEPARTMENT_PHOTOS = {
  general: generalPhoto,
  cardiology: cardiologyPhoto,
  pediatrics: pediatricsPhoto,
  gastro: gastroPhoto,
  orthopedics: orthopedicsPhoto,
  ent: entPhoto,
  ophthalmology: ophthalmologyPhoto,
  neurology: neurologyPhoto,
  pulmonology: pulmonologyPhoto,
  obgyn: obgynPhoto,
};

/**
 * Trả về ảnh icon Matte 3D sứ y khoa chuẩn cho 10 chuyên khoa lâm sàng Life Care
 * dựa trên tên chuyên khoa (VI/EN, không phân biệt dấu).
 */
export const getSpecialty3DIcon = (name = "") => {
  return SPECIALTY_3D_ICONS[resolveDepartmentKey(name)] || generalIcon;
};

/**
 * Trả về ảnh chụp lâm sàng chuẩn bệnh viện quốc tế cho từng chuyên khoa Life Care.
 */
export const getDepartmentPhoto = (name = "") => {
  return DEPARTMENT_PHOTOS[resolveDepartmentKey(name)] || generalPhoto;
};
