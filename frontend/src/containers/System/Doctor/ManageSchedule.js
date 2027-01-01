import { showConfirm } from "../../../components/dialog/dialog";
import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import Select from "react-select";
import { toast } from "react-toastify";
import _ from "lodash";
import moment from "moment";
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Repeat,
  RotateCcw,
  Stethoscope,
  Sun,
  Sunset,
  Users,
} from "lucide-react";
import * as actions from "../../../store/actions";
import { LANGUAGE } from "../../../utils";
import DatePicker from "../../../components/Input/DatePicker";
import {
  getDetailDoctorByIdServices,
  getScheduleDoctorByDate,
  saveBulkScheduleDoctor,
} from "../../../services/doctorServices";
import { getManageScheduleCopy } from "./manageScheduleI18n";
import "./ManageSchedule.scss";

const CAPACITY_OPTIONS = [5, 8, 10, 12, 15];
const MORNING_KEYS = ["T1", "T2", "T3", "T4"];
const AFTERNOON_KEYS = ["T5", "T6", "T7", "T8"];

const startOfDayDate = (d = new Date()) => {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
};

const formatVnd = (raw) => {
  const digits = String(raw || "").replace(/[^\d]/g, "");
  const n = Number(digits);
  if (!n) return "300.000";
  return n.toLocaleString("vi-VN");
};

class ManageSchedule extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedDoctorOption: null,
      currentDate: startOfDayDate(),
      arrAllDoctor: [],
      rangeTime: [],
      existingSlotMap: {},
      savedCapacity: 10,
      doctorDetail: null,
      maxPatientsPerSlot: 10,
      applyWeekMode: false,
      weeklyScheduleSummary: [],
      isLoadingDay: false,
      isLoadingWeek: false,
      isSaving: false,
    };
  }

  async componentDidMount() {
    this.props.getAllDoctor();
    this.props.getAllScheduleTime();

    if (this.props.allScheduleTimeRedux?.length) {
      this.syncRangeTimeFromRedux(this.props.allScheduleTimeRedux, {});
    }

    const { userInfo } = this.props;
    if (userInfo && userInfo.roleId === "R2") {
      const doctorOption = {
        value: userInfo.id,
        label: `${userInfo.firstName || ""} ${userInfo.lastName || ""}`.trim(),
      };
      this.setState({ selectedDoctorOption: doctorOption });
      await this.loadDoctorContext(userInfo.id, this.state.currentDate);
    }
  }

  async componentDidUpdate(prevProps, prevState) {
    const { listAllDoctorRedux, allScheduleTimeRedux, userInfo, language } = this.props;

    if (
      prevProps.listAllDoctorRedux !== listAllDoctorRedux ||
      prevProps.language !== language
    ) {
      const dataSelect = this.buildDataInputSelect(listAllDoctorRedux);
      this.setState({ arrAllDoctor: dataSelect });

      if (!this.state.selectedDoctorOption && dataSelect.length > 0) {
        let initialDoctor = dataSelect[0];
        if (userInfo && userInfo.roleId === "R2") {
          const found = dataSelect.find((d) => Number(d.value) === Number(userInfo.id));
          if (found) initialDoctor = found;
        }
        this.setState({ selectedDoctorOption: initialDoctor });
        this.loadDoctorContext(initialDoctor.value, this.state.currentDate);
      } else if (prevProps.language !== language && this.state.selectedDoctorOption?.value) {
        this.fetchDoctorDetails(this.state.selectedDoctorOption.value);
      }
    }

    if (prevProps.allScheduleTimeRedux !== allScheduleTimeRedux) {
      this.syncRangeTimeFromRedux(allScheduleTimeRedux, this.state.existingSlotMap);
    }

    const dateChanged =
      prevState.currentDate?.getTime() !== this.state.currentDate?.getTime();
    const docChanged =
      prevState.selectedDoctorOption?.value !== this.state.selectedDoctorOption?.value;

    if ((dateChanged || docChanged) && this.state.selectedDoctorOption?.value) {
      const doctorId = this.state.selectedDoctorOption.value;
      await this.loadExistingSchedule(doctorId, this.state.currentDate);

      const prevWeekKey = prevState.currentDate
        ? moment(prevState.currentDate).startOf("isoWeek").format("YYYY-MM-DD")
        : "";
      const curWeekKey = moment(this.state.currentDate)
        .startOf("isoWeek")
        .format("YYYY-MM-DD");

      if (docChanged || prevWeekKey !== curWeekKey) {
        this.loadWeeklySummary(doctorId, this.state.currentDate);
      }
    }
  }

  loadDoctorContext = async (doctorId, date) => {
    await Promise.all([
      this.fetchDoctorDetails(doctorId),
      this.loadExistingSchedule(doctorId, date),
      this.loadWeeklySummary(doctorId, date),
    ]);
  };

  syncRangeTimeFromRedux = (slotsSource, slotMap) => {
    const list = Array.isArray(slotsSource) ? slotsSource : [];
    const mapped = list.map((item) => {
      const existing = slotMap[item.keyMap];
      const isOpen = Boolean(existing && existing.status !== "closed");
      return {
        ...item,
        isSelected: isOpen,
        currentNumber: existing ? Number(existing.currentNumber || 0) : 0,
        maxNumber: existing ? Number(existing.maxNumber || 0) : 0,
        savedStatus: existing ? existing.status : null,
      };
    });
    this.setState({ rangeTime: mapped });
  };

  fetchDoctorDetails = async (doctorId) => {
    try {
      const res = await getDetailDoctorByIdServices(
        doctorId,
        this.props.language || "vi"
      );
      if (res && res.errCode === 0 && res.data) {
        this.setState({ doctorDetail: res.data });
      }
    } catch (e) {
      console.error("Error fetching doctor details:", e);
    }
  };

  loadExistingSchedule = async (doctorId, date) => {
    this.setState({ isLoadingDay: true });
    try {
      const formattedDate = startOfDayDate(date).getTime();
      const res = await getScheduleDoctorByDate(doctorId, formattedDate);
      const slots = res && res.errCode === 0 && Array.isArray(res.data) ? res.data : [];

      const slotMap = {};
      let detectedCap = null;
      slots.forEach((s) => {
        slotMap[s.timeType] = s;
        if (s.status !== "closed" && Number(s.maxNumber) > 0 && detectedCap === null) {
          detectedCap = Number(s.maxNumber);
        }
      });

      const capacity = detectedCap || this.state.maxPatientsPerSlot || 10;
      this.setState(
        {
          existingSlotMap: slotMap,
          maxPatientsPerSlot: capacity,
          savedCapacity: capacity,
        },
        () => {
          const source = this.props.allScheduleTimeRedux?.length
            ? this.props.allScheduleTimeRedux
            : this.state.rangeTime;
          this.syncRangeTimeFromRedux(source, slotMap);
        }
      );
    } catch (e) {
      console.error("Error loading existing schedule:", e);
    } finally {
      this.setState({ isLoadingDay: false });
    }
  };

  loadWeeklySummary = async (doctorId, anchorDate) => {
    if (!doctorId) return;
    this.setState({ isLoadingWeek: true });
    try {
      const startOfWeek = moment(anchorDate || new Date()).startOf("isoWeek");
      const weekDates = [];
      for (let i = 0; i < 6; i++) {
        weekDates.push(moment(startOfWeek).add(i, "days"));
      }

      const responses = await Promise.all(
        weekDates.map((mDate) =>
          getScheduleDoctorByDate(doctorId, mDate.startOf("day").valueOf()).catch(
            () => ({ errCode: -1, data: [] })
          )
        )
      );

      const summary = weekDates.map((mDate, idx) => {
        const res = responses[idx];
        const rows =
          res && res.errCode === 0 && Array.isArray(res.data)
            ? res.data.filter((s) => s.status !== "closed")
            : [];
        const openSlots = rows.length;
        const bookedCount = rows.reduce(
          (sum, s) => sum + (Number(s.currentNumber) || 0),
          0
        );
        const totalCap = rows.reduce(
          (sum, s) => sum + (Number(s.maxNumber) || 0),
          0
        );

        return {
          dateObj: mDate.toDate(),
          dateMs: mDate.startOf("day").valueOf(),
          dayOfWeek: mDate.day(),
          fullDateStr: mDate.format("DD/MM/YYYY"),
          isToday: mDate.isSame(moment(), "day"),
          openSlots,
          bookedCount,
          totalCap,
        };
      });

      this.setState({ weeklyScheduleSummary: summary });
    } catch (e) {
      console.error("Error loading weekly summary:", e);
    } finally {
      this.setState({ isLoadingWeek: false });
    }
  };

  buildDataInputSelect = (inputData) => {
    const language = this.props.language;
    if (!Array.isArray(inputData)) return [];
    return inputData.map((item) => ({
      value: item.id,
      label:
        language === LANGUAGE.VI
          ? `${item.firstName || ""} ${item.lastName || ""}`.trim()
          : `${item.lastName || ""} ${item.firstName || ""}`.trim(),
    }));
  };

  getRemainingWorkdaysInWeek = () => {
    const anchor = moment(this.state.currentDate);
    const startOfWeek = moment(anchor).startOf("isoWeek");
    const todayStart = moment().startOf("day");
    const result = [];
    for (let i = 0; i < 5; i++) {
      const d = moment(startOfWeek).add(i, "days").startOf("day");
      if (!d.isBefore(todayStart, "day")) {
        result.push(d.valueOf());
      }
    }
    if (result.length === 0) {
      result.push(startOfDayDate(this.state.currentDate).getTime());
    }
    return result;
  };

  handleChangeDoctor = (selectedOption) => {
    this.setState({ selectedDoctorOption: selectedOption, applyWeekMode: false });
    if (selectedOption?.value) {
      this.fetchDoctorDetails(selectedOption.value);
    }
  };

  handleOnChangeDatePicker = (date) => {
    if (date && date[0]) {
      this.setState({
        currentDate: startOfDayDate(date[0]),
        applyWeekMode: false,
      });
    }
  };

  handleQuickDateSelect = (type) => {
    const today = startOfDayDate();
    if (type === "today") {
      this.setState({ currentDate: today, applyWeekMode: false });
    } else if (type === "tomorrow") {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      this.setState({ currentDate: tomorrow, applyWeekMode: false });
    } else if (type === "week") {
      this.setState((prev) => ({ applyWeekMode: !prev.applyWeekMode }));
    }
  };

  handleClickBtnTime = (time) => {
    const t = getManageScheduleCopy(this.props.language);
    if (time.isSelected && time.currentNumber > 0) {
      const label =
        this.props.language === LANGUAGE.EN ? time.valueEn : time.valueVi;
      toast.warn(t.toastProtectedSlot(label, time.currentNumber));
      return;
    }

    this.setState((prevState) => ({
      rangeTime: prevState.rangeTime.map((item) =>
        item.keyMap === time.keyMap
          ? { ...item, isSelected: !item.isSelected }
          : item
      ),
    }));
  };

  handleToggleAllSession = (session) => {
    const t = getManageScheduleCopy(this.props.language);
    const { rangeTime } = this.state;
    const targetKeys = session === "MORNING" ? MORNING_KEYS : AFTERNOON_KEYS;
    const slotsInSession = rangeTime.filter((r) => targetKeys.includes(r.keyMap));
    const allSelected = slotsInSession.every((r) => r.isSelected);

    let skippedBooked = 0;
    this.setState((prevState) => ({
      rangeTime: prevState.rangeTime.map((item) => {
        if (!targetKeys.includes(item.keyMap)) return item;
        if (allSelected && item.currentNumber > 0) {
          skippedBooked += 1;
          return item;
        }
        return { ...item, isSelected: !allSelected };
      }),
    }));
    if (allSelected && skippedBooked > 0) {
      toast.info(t.toastLockedNotice(skippedBooked));
    }
  };

  handleCopyLastWeek = async () => {
    const t = getManageScheduleCopy(this.props.language);
    const { selectedDoctorOption, currentDate } = this.state;
    if (!selectedDoctorOption?.value) return;

    const lastWeekDate = moment(currentDate)
      .subtract(7, "days")
      .startOf("day")
      .valueOf();
    try {
      const res = await getScheduleDoctorByDate(
        selectedDoctorOption.value,
        lastWeekDate
      );
      const rows =
        res && res.errCode === 0 && Array.isArray(res.data)
          ? res.data.filter((s) => s.status !== "closed")
          : [];
      if (rows.length > 0) {
        const lastWeekKeys = new Set(rows.map((s) => s.timeType));
        const copiedCap = Number(rows[0].maxNumber) || this.state.maxPatientsPerSlot;
        this.setState((prevState) => ({
          maxPatientsPerSlot: CAPACITY_OPTIONS.includes(copiedCap)
            ? copiedCap
            : prevState.maxPatientsPerSlot,
          rangeTime: prevState.rangeTime.map((slot) => ({
            ...slot,
            // Bảo vệ ca đã có bệnh nhân đặt hôm nay
            isSelected: slot.currentNumber > 0 ? true : lastWeekKeys.has(slot.keyMap),
          })),
        }));
        toast.success(t.toastCopySuccess(rows.length));
      } else {
        toast.info(t.toastCopyEmpty);
      }
    } catch (e) {
      toast.error(t.toastCopyFail);
    }
  };

  handleRepeatNext4Weeks = async () => {
    const t = getManageScheduleCopy(this.props.language);
    const { selectedDoctorOption, currentDate, rangeTime, maxPatientsPerSlot, isSaving } =
      this.state;
    if (isSaving) return;
    if (!selectedDoctorOption?.value) {
      toast.warn(t.toastSelectDoctor);
      return;
    }

    const selectedSlots = rangeTime.filter((s) => s.isSelected);
    if (selectedSlots.length === 0) {
      toast.warn(t.toastRepeatNeedSlot);
      return;
    }

    const dayLabel = t.daysShort[moment(currentDate).day()];
    if (!(await showConfirm(t.confirmRepeat4Weeks(selectedSlots.length, dayLabel)))) {
      return;
    }

    const targetDates = [1, 2, 3, 4].map((w) =>
      moment(currentDate).add(w * 7, "days").startOf("day").valueOf()
    );
    const arrSchedule = [];
    targetDates.forEach((dMs) => {
      selectedSlots.forEach((slot) => {
        arrSchedule.push({
          doctorId: selectedDoctorOption.value,
          date: dMs,
          timeType: slot.keyMap,
          maxNumber: maxPatientsPerSlot,
        });
      });
    });

    this.setState({ isSaving: true });
    try {
      const res = await saveBulkScheduleDoctor({
        doctorId: selectedDoctorOption.value,
        formatedDate: targetDates[0],
        targetDates,
        arrSchedule,
        maxNumber: maxPatientsPerSlot,
        sync: true,
      });
      if (res && res.errCode === 0) {
        toast.success(t.toastSavedRepeat(selectedSlots.length, 4));
        if (res.lockedSlots?.length > 0) {
          toast.info(t.toastLockedNotice(res.lockedSlots.length));
        }
      } else {
        toast.error(res?.errMessage || t.toastSaveFail);
      }
    } catch (e) {
      console.error(e);
      toast.error(t.toastSaveError);
    } finally {
      this.setState({ isSaving: false });
    }
  };

  handleRevertChanges = () => {
    const t = getManageScheduleCopy(this.props.language);
    const { existingSlotMap, savedCapacity } = this.state;
    const source = this.props.allScheduleTimeRedux?.length
      ? this.props.allScheduleTimeRedux
      : this.state.rangeTime;
    this.setState({ maxPatientsPerSlot: savedCapacity, applyWeekMode: false }, () => {
      this.syncRangeTimeFromRedux(source, existingSlotMap);
      toast.info(t.toastReverted);
    });
  };

  handleSaveSchedule = async () => {
    const t = getManageScheduleCopy(this.props.language);
    const {
      rangeTime,
      selectedDoctorOption,
      currentDate,
      maxPatientsPerSlot,
      applyWeekMode,
      isSaving,
    } = this.state;

    if (isSaving) return;
    if (!selectedDoctorOption || _.isEmpty(selectedDoctorOption)) {
      toast.warn(t.toastSelectDoctor);
      return;
    }
    if (!currentDate) {
      toast.warn(t.toastSelectDate);
      return;
    }

    const selectedTime = rangeTime.filter((item) => item.isSelected);
    const targetDates = applyWeekMode
      ? this.getRemainingWorkdaysInWeek()
      : [startOfDayDate(currentDate).getTime()];

    const arrSchedule = [];
    targetDates.forEach((dMs) => {
      selectedTime.forEach((slot) => {
        arrSchedule.push({
          doctorId: selectedDoctorOption.value,
          date: dMs,
          timeType: slot.keyMap,
          maxNumber: maxPatientsPerSlot,
        });
      });
    });

    this.setState({ isSaving: true });
    try {
      const res = await saveBulkScheduleDoctor({
        arrSchedule,
        doctorId: selectedDoctorOption.value,
        formatedDate: targetDates[0],
        targetDates,
        maxNumber: maxPatientsPerSlot,
        sync: true,
      });

      if (res && res.errCode === 0) {
        if (applyWeekMode) {
          toast.success(t.toastSavedWeek(selectedTime.length, targetDates.length));
        } else {
          toast.success(t.toastSavedDay(selectedTime.length));
        }
        if (res.lockedSlots && res.lockedSlots.length > 0) {
          toast.info(t.toastLockedNotice(res.lockedSlots.length));
        }
        this.setState({ applyWeekMode: false });
        await Promise.all([
          this.loadExistingSchedule(selectedDoctorOption.value, currentDate),
          this.loadWeeklySummary(selectedDoctorOption.value, currentDate),
        ]);
      } else {
        toast.error(res?.errMessage || t.toastSaveFail);
      }
    } catch (e) {
      console.error(e);
      toast.error(t.toastSaveError);
    } finally {
      this.setState({ isSaving: false });
    }
  };

  renderSlotCard = (item, t) => {
    const { maxPatientsPerSlot } = this.state;
    const { language } = this.props;
    const label = language === LANGUAGE.EN ? item.valueEn : item.valueVi;
    const hasBookings = item.currentNumber > 0;
    const effectiveCap =
      item.isSelected
        ? Math.max(maxPatientsPerSlot, item.currentNumber || 0)
        : maxPatientsPerSlot;

    return (
      <button
        type="button"
        key={item.keyMap || item.id}
        className={`ms-slot-card ${item.isSelected ? "is-open" : "is-closed"} ${
          hasBookings ? "has-bookings" : ""
        }`}
        onClick={() => this.handleClickBtnTime(item)}
        title={hasBookings ? t.slotProtectedHint : ""}
      >
        <div className="ms-slot-top">
          <span className="ms-slot-time">{label}</span>
          {hasBookings && (
            <span className="ms-slot-lock">
              <Lock size={13} />
            </span>
          )}
        </div>
        <div className="ms-slot-status">
          {item.isSelected ? (
            <>
              <Check size={14} />
              <span>{t.slotOpen}</span>
            </>
          ) : (
            <span>{t.slotOff}</span>
          )}
        </div>
        <div className="ms-slot-meta">
          {item.isSelected
            ? hasBookings
              ? t.slotBookedCount(item.currentNumber, effectiveCap)
              : t.slotMaxOnly(effectiveCap)
            : t.slotClickToOpen}
        </div>
      </button>
    );
  };

  render() {
    const {
      rangeTime,
      selectedDoctorOption,
      currentDate,
      doctorDetail,
      maxPatientsPerSlot,
      applyWeekMode,
      weeklyScheduleSummary,
      arrAllDoctor,
      isLoadingDay,
      isLoadingWeek,
      isSaving,
    } = this.state;

    const { userInfo, language } = this.props;
    const t = getManageScheduleCopy(language);
    const isDoctorRole = userInfo && userInfo.roleId === "R2";

    const morningSlots = rangeTime.filter((item) => MORNING_KEYS.includes(item.keyMap));
    const afternoonSlots = rangeTime.filter((item) => AFTERNOON_KEYS.includes(item.keyMap));

    const selectedSlots = rangeTime.filter((item) => item.isSelected);
    const selectedSlotsCount = selectedSlots.length;
    const totalBookedToday = rangeTime.reduce(
      (sum, s) => sum + (Number(s.currentNumber) || 0),
      0
    );
    const estimatedCapacity = selectedSlots.reduce(
      (sum, s) => sum + Math.max(maxPatientsPerSlot, Number(s.currentNumber) || 0),
      0
    );

    const posLabel =
      language === LANGUAGE.EN
        ? doctorDetail?.positionData?.valueEn
        : doctorDetail?.positionData?.valueVi;
    const doctorName =
      doctorDetail && doctorDetail.firstName
        ? `${posLabel && posLabel !== "None" && posLabel !== "Không" ? `${posLabel} ` : `${t.defaultRolePrefix} `}${doctorDetail.firstName} ${doctorDetail.lastName || ""}`.trim()
        : selectedDoctorOption?.label || t.defaultDoctorLabel;

    const specialtyName =
      doctorDetail?.Doctor_Infor?.specialtyName ||
      doctorDetail?.Doctor_Infor?.specialtyData?.name ||
      t.defaultSpecialty;

    const assignedRoom = doctorDetail?.assignedRoom;
    const clinicLabel = assignedRoom
      ? `${assignedRoom.name} (${assignedRoom.code}${assignedRoom.floor ? ` · ${t.floorPrefix} ${assignedRoom.floor}` : ""})`
      : doctorDetail?.Doctor_Infor?.nameClinic || t.defaultClinic;

    const doctorAvatar = doctorDetail?.image || userInfo?.image;
    const doctorInitials = doctorName
      .split(/\s+/)
      .slice(-2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();

    const rawPrice =
      language === LANGUAGE.EN
        ? doctorDetail?.Doctor_Infor?.priceTypeData?.valueEn ||
          doctorDetail?.Doctor_Infor?.priceTypeData?.valueVi
        : doctorDetail?.Doctor_Infor?.priceTypeData?.valueVi;
    const formattedPrice = formatVnd(rawPrice);

    const dateFormatted = moment(currentDate).format("DD/MM/YYYY");
    const todayMs = startOfDayDate().getTime();
    const tomorrowMs = moment().startOf("day").add(1, "days").valueOf();
    const curMs = startOfDayDate(currentDate).getTime();
    const weekTargetDays = this.getRemainingWorkdaysInWeek();

    const approxMinutesPerVisit = Math.max(5, Math.round(60 / maxPatientsPerSlot));

    return (
      <div className="ms-page">
        <div className="ms-shell">
          {/* Hero Header */}
          <div className="ms-hero">
            <div className="ms-hero-left">
              <div className="ms-hero-icon">
                <CalendarDays size={26} />
              </div>
              <div>
                <div className="ms-hero-badge">
                  <span className="ms-dot-pulse" />
                  <span>{isDoctorRole ? t.badgeDoctor : t.badgeAdmin}</span>
                </div>
                <h1 className="ms-hero-title">
                  {isDoctorRole ? t.titleDoctor : t.titleAdmin}
                </h1>
                <p className="ms-hero-sub">{t.subtitle}</p>
              </div>
            </div>

            <div className="ms-hero-actions">
              <button
                type="button"
                className="ms-btn ms-btn-ghost"
                onClick={this.handleCopyLastWeek}
                disabled={isSaving}
              >
                <Copy size={15} />
                <span>{t.btnCopyLastWeek}</span>
              </button>
              <button
                type="button"
                className="ms-btn ms-btn-ghost"
                onClick={this.handleRepeatNext4Weeks}
                disabled={isSaving}
              >
                <Repeat size={15} />
                <span>{t.btnRepeat4Weeks}</span>
              </button>
              {isDoctorRole && (
                <Link to="/doctor/queue" className="ms-btn ms-btn-outline-blue">
                  <Stethoscope size={15} />
                  <span>{t.btnGoQueue}</span>
                  <ArrowRight size={14} />
                </Link>
              )}
            </div>
          </div>

          {/* Main 2-column Layout */}
          <div className="ms-layout">
            {/* LEFT COLUMN */}
            <div className="ms-left">
              {/* Doctor Profile + Date Picker Row */}
              <div className="ms-top-row">
                <div className="ms-card ms-doctor-card">
                  <div className="ms-avatar">
                    {doctorAvatar ? (
                      <img src={doctorAvatar} alt={doctorName} />
                    ) : (
                      <span>{doctorInitials || "BS"}</span>
                    )}
                  </div>
                  <div className="ms-doc-meta">
                    <div className="ms-status-pill">
                      <span className="ms-dot-pulse" />
                      <span>{t.statusReady}</span>
                    </div>
                    <div className="ms-doc-name" title={doctorName}>
                      {doctorName}
                    </div>
                    <div
                      className="ms-doc-sub"
                      title={`${specialtyName} • ${clinicLabel}`}
                    >
                      {specialtyName} • {clinicLabel}
                    </div>

                    {!isDoctorRole && (
                      <div className="ms-admin-select">
                        <Select
                          value={selectedDoctorOption}
                          onChange={this.handleChangeDoctor}
                          options={arrAllDoctor}
                          placeholder={t.selectDoctorPh}
                          classNamePrefix="ms-select"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="ms-card ms-date-card">
                  <div className="ms-date-head">
                    <span className="ms-date-label">{t.dateLabel} *</span>
                    <span className="ms-today-hint">
                      {t.todayHint}: {moment().format("DD/MM/YYYY")}
                    </span>
                  </div>
                  <div className="ms-date-input-wrap">
                    <Calendar size={16} className="ms-date-icon" />
                    <DatePicker
                      onChange={this.handleOnChangeDatePicker}
                      className="form-control ms-date-input"
                      value={currentDate}
                      minDate={new Date(new Date().setDate(new Date().getDate() - 1))}
                    />
                  </div>
                  <div className="ms-quick-chips">
                    <button
                      type="button"
                      className={`ms-chip ${!applyWeekMode && curMs === todayMs ? "is-active" : ""}`}
                      onClick={() => this.handleQuickDateSelect("today")}
                    >
                      {t.quickToday} ({t.daysShort[moment().day()]})
                    </button>
                    <button
                      type="button"
                      className={`ms-chip ${!applyWeekMode && curMs === tomorrowMs ? "is-active" : ""}`}
                      onClick={() => this.handleQuickDateSelect("tomorrow")}
                    >
                      {t.quickTomorrow} ({t.daysShort[moment().add(1, "days").day()]})
                    </button>
                    <button
                      type="button"
                      className={`ms-chip ${applyWeekMode ? "is-active-teal" : ""}`}
                      onClick={() => this.handleQuickDateSelect("week")}
                    >
                      {t.quickWeek}
                    </button>
                  </div>
                </div>
              </div>

              {applyWeekMode && (
                <div className="ms-week-banner">
                  <Info size={16} />
                  <span>{t.weekModeBanner(weekTargetDays.length)}</span>
                  <button
                    type="button"
                    className="ms-week-banner-close"
                    onClick={() => this.setState({ applyWeekMode: false })}
                  >
                    {t.weekModeCancel}
                  </button>
                </div>
              )}

              {/* Parameters Row (Dynamic Duration + Real Editable Capacity) */}
              <div className="ms-params-row">
                <div className="ms-param-card">
                  <div className="ms-param-left">
                    <div className="ms-param-icon is-blue">
                      <Clock size={18} />
                    </div>
                    <div>
                      <div className="ms-param-title">{t.paramDurationTitle}</div>
                      <div className="ms-param-sub">{t.paramDurationSub}</div>
                    </div>
                  </div>
                  <div className="ms-param-pill">
                    {t.paramDurationVal(approxMinutesPerVisit)}
                  </div>
                </div>

                <div className="ms-param-card">
                  <div className="ms-param-left">
                    <div className="ms-param-icon is-teal">
                      <Users size={18} />
                    </div>
                    <div>
                      <div className="ms-param-title">{t.paramCapTitle}</div>
                      <div className="ms-param-sub">{t.paramCapSub}</div>
                    </div>
                  </div>
                  <select
                    className="ms-cap-select"
                    value={maxPatientsPerSlot}
                    onChange={(e) =>
                      this.setState({ maxPatientsPerSlot: Number(e.target.value) })
                    }
                  >
                    {CAPACITY_OPTIONS.map((cap) => (
                      <option key={cap} value={cap}>
                        {cap} {t.paramCapUnit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Slots Card */}
              <div className="ms-card ms-slots-card">
                <div className="ms-slots-head">
                  <div>
                    <h3 className="ms-slots-title">
                      <CalendarCheck size={18} className="text-primary" />
                      <span>{t.slotsTitle}</span>
                    </h3>
                    <p className="ms-slots-desc">{t.slotsDesc}</p>
                  </div>
                  <div className="ms-legend">
                    <span className="ms-leg-item">
                      <span className="ms-leg-dot is-open" />
                      {t.legendOpen}
                    </span>
                    <span className="ms-leg-item">
                      <span className="ms-leg-dot is-off" />
                      {t.legendOff}
                    </span>
                    <span className="ms-leg-item">
                      <span className="ms-leg-dot is-booked" />
                      {t.legendBooked}
                    </span>
                  </div>
                </div>

                {isLoadingDay ? (
                  <div className="ms-loading-slots">
                    <Loader2 size={24} className="ms-spin text-primary" />
                  </div>
                ) : (
                  <>
                    {/* Morning */}
                    <div className="ms-session">
                      <div className="ms-session-head">
                        <div className="ms-session-title">
                          <Sun size={16} className="ms-icon-morning" />
                          <span>{t.morningTitle}</span>
                        </div>
                        <button
                          type="button"
                          className="ms-toggle-all"
                          onClick={() => this.handleToggleAllSession("MORNING")}
                        >
                          {t.toggleAllMorning}
                        </button>
                      </div>
                      <div className="ms-slots-grid">
                        {morningSlots.map((item) => this.renderSlotCard(item, t))}
                      </div>
                    </div>

                    {/* Afternoon */}
                    <div className="ms-session">
                      <div className="ms-session-head">
                        <div className="ms-session-title">
                          <Sunset size={16} className="ms-icon-afternoon" />
                          <span>{t.afternoonTitle}</span>
                        </div>
                        <button
                          type="button"
                          className="ms-toggle-all"
                          onClick={() => this.handleToggleAllSession("AFTERNOON")}
                        >
                          {t.toggleAllAfternoon}
                        </button>
                      </div>
                      <div className="ms-slots-grid">
                        {afternoonSlots.map((item) => this.renderSlotCard(item, t))}
                      </div>
                    </div>
                  </>
                )}

                {/* Footer Bar */}
                <div className="ms-slots-footer">
                  <div className="ms-summary-stat">
                    <Info size={16} className="text-primary" />
                    <span>
                      {t.summarySelected}:{" "}
                      <strong>
                        {selectedSlotsCount} {t.summarySlots}
                      </strong>{" "}
                      • {t.summaryCapacity}:{" "}
                      <strong>
                        {estimatedCapacity} {t.summaryPatients}
                      </strong>
                      {totalBookedToday > 0 && (
                        <>
                          {" "}
                          • {t.summaryBookedToday}:{" "}
                          <strong className="text-primary">{totalBookedToday}</strong>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="ms-footer-btns">
                    <button
                      type="button"
                      className="ms-btn ms-btn-ghost"
                      onClick={this.handleRevertChanges}
                      disabled={isSaving}
                    >
                      <RotateCcw size={15} />
                      <span>{t.btnRevert}</span>
                    </button>
                    <button
                      type="button"
                      className="ms-btn ms-btn-primary"
                      onClick={this.handleSaveSchedule}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <>
                          <Loader2 size={15} className="ms-spin" />
                          <span>{t.btnSaving}</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={15} />
                          <span>
                            {applyWeekMode
                              ? t.btnSaveWeek(selectedSlotsCount, weekTargetDays.length)
                              : t.btnSaveDay(selectedSlotsCount)}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="ms-right">
              {/* Live Patient Preview */}
              <div className="ms-card ms-preview-card">
                <div className="ms-preview-head">
                  <div className="ms-preview-title">
                    <span className="ms-dot-pulse" />
                    <span>{t.previewTitle}</span>
                  </div>
                  <span className="ms-live-tag">{t.previewBadge}</span>
                </div>
                <p className="ms-preview-desc">{t.previewDesc}</p>

                <div className="ms-mockup">
                  <div className="ms-mockup-doc">
                    <div className="ms-mini-avatar">
                      {doctorAvatar ? (
                        <img src={doctorAvatar} alt={doctorName} />
                      ) : (
                        <span>{doctorInitials || "BS"}</span>
                      )}
                    </div>
                    <div>
                      <div className="ms-mini-name">{doctorName}</div>
                      <div className="ms-mini-price">
                        {t.previewFee}: <strong>{formattedPrice} đ</strong>
                      </div>
                    </div>
                  </div>

                  <div className="ms-mockup-slots">
                    <div className="ms-mockup-slots-title">
                      <Calendar size={14} />
                      <span>{t.previewSlotsTitle(dateFormatted)}</span>
                    </div>
                    {selectedSlots.length > 0 ? (
                      <div className="ms-mockup-grid">
                        {selectedSlots.map((slot) => (
                          <div key={slot.keyMap || slot.id} className="ms-mini-slot">
                            {language === LANGUAGE.EN ? slot.valueEn : slot.valueVi}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="ms-mockup-empty">{t.previewEmpty}</div>
                    )}
                  </div>

                  <div className="ms-mockup-footer">
                    <CheckCircle2 size={14} />
                    <span>{t.previewFooter}</span>
                  </div>
                </div>
              </div>

              {/* Real Weekly Schedule Summary */}
              <div className="ms-card ms-weekly-card">
                <div className="ms-weekly-head">
                  <span className="ms-weekly-title">{t.weeklyTitle}</span>
                  <button
                    type="button"
                    className="ms-weekly-refresh"
                    onClick={() =>
                      selectedDoctorOption?.value &&
                      this.loadWeeklySummary(selectedDoctorOption.value, currentDate)
                    }
                    disabled={isLoadingWeek}
                  >
                    <RefreshCw size={13} className={isLoadingWeek ? "ms-spin" : ""} />
                    <span>{t.weeklyRefresh}</span>
                  </button>
                </div>

                {isLoadingWeek && weeklyScheduleSummary.length === 0 ? (
                  <div className="ms-weekly-loading">
                    <Loader2 size={18} className="ms-spin text-primary" />
                    <span>{t.weeklyLoading}</span>
                  </div>
                ) : (
                  <div className="ms-week-list">
                    {weeklyScheduleSummary.map((day) => {
                      const isViewing = day.dateMs === curMs;
                      const dayLabel = t.daysShort[day.dayOfWeek];
                      return (
                        <button
                          type="button"
                          key={day.fullDateStr}
                          className={`ms-day-row ${isViewing ? "is-viewing" : ""}`}
                          onClick={() =>
                            this.setState({
                              currentDate: startOfDayDate(day.dateObj),
                              applyWeekMode: false,
                            })
                          }
                        >
                          <div className="ms-day-left">
                            <span className="ms-day-badge">{dayLabel}</span>
                            <span className="ms-day-date">{day.fullDateStr}</span>
                            {day.isToday && (
                              <span className="ms-day-today">{t.weeklyTodayTag}</span>
                            )}
                          </div>
                          <span
                            className={`ms-day-status ${
                              day.openSlots > 0
                                ? day.isToday
                                  ? "is-today"
                                  : "is-open"
                                : "is-off"
                            }`}
                          >
                            {day.openSlots > 0
                              ? t.weeklyStatus(
                                  day.openSlots,
                                  day.bookedCount,
                                  day.totalCap
                                )
                              : t.weeklyOff}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="ms-weekly-tip">
                  <Info size={15} />
                  <span>{t.weeklyTip}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  isLoggedIn: state.user.isLoggedIn,
  language: state.app.language,
  userInfo: state.user.userInfo,
  listAllDoctorRedux: state.admin.listAllDoctor,
  allScheduleTimeRedux: state.admin.listScheduleTime,
});

const mapDispatchToProps = (dispatch) => ({
  getAllDoctor: () => dispatch(actions.getAllDoctor()),
  getAllScheduleTime: () => dispatch(actions.getAllScheduleTime()),
});

export default connect(mapStateToProps, mapDispatchToProps)(ManageSchedule);
