import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Home,
  Info,
  Loader2,
  MapPin,
  Stethoscope,
  Users,
} from "lucide-react";
import _ from "lodash";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import DoctorSchedule from "../Doctor/DoctorSchedule";
import DoctorExtraInfor from "../Doctor/DoctorExtraInfor";
import ProfileDoctor from "../Doctor/ProfileDoctor";
import {
  getAllDetailSpecialtyById,
  getAllCodeServices,
} from "../../../services/userServices";
import { LANGUAGE } from "../../../utils/constant";
import "./DetailSpecialty.scss";

class DetailSpecialty extends Component {
  constructor(props) {
    super(props);
    this.state = {
      arrDoctorId: [],
      dataDetailSpecialty: {},
      listProvince: [],
      selectedLocation: "ALL",
      loading: true,
      expandedDesc: false,
    };
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    this.fetchSpecialtyDetail("ALL");
  }

  componentDidUpdate(prevProps) {
    const prevId = prevProps.match?.params?.id;
    const curId = this.props.match?.params?.id;
    if (prevId !== curId || prevProps.language !== this.props.language) {
      if (prevId !== curId) window.scrollTo(0, 0);
      this.fetchSpecialtyDetail(
        prevId !== curId ? "ALL" : this.state.selectedLocation
      );
    }
  }

  fetchSpecialtyDetail = async (location = "ALL") => {
    const id = this.props.match?.params?.id;
    if (!id) {
      this.setState({ loading: false });
      return;
    }

    try {
      this.setState({ loading: true });
      const [res, resProvince] = await Promise.all([
        getAllDetailSpecialtyById({
          id,
          location,
          lang: this.props.language,
        }),
        getAllCodeServices("PROVINCE"),
      ]);

      if (res && res.errCode === 0) {
        const data = res.data || {};
        const arrDoctorId = [];
        if (data && !_.isEmpty(data) && Array.isArray(data.doctorSpecialty)) {
          const sorted = [...data.doctorSpecialty].sort(
            (a, b) => a.doctorId - b.doctorId
          );
          sorted.forEach((item) => {
            if (item.doctorId) arrDoctorId.push(item.doctorId);
          });
        }

        const dataProvince =
          resProvince &&
          resProvince.errCode === 0 &&
          Array.isArray(resProvince.data)
            ? [
                {
                  createdAt: null,
                  keyMap: "ALL",
                  type: "PROVINCE",
                  valueEn: "All locations",
                  valueVi: "Toàn quốc",
                },
                ...resProvince.data,
              ]
            : this.state.listProvince;

        this.setState({
          dataDetailSpecialty: data,
          arrDoctorId,
          listProvince: dataProvince,
          selectedLocation: location,
          loading: false,
        });
      } else {
        this.setState({
          dataDetailSpecialty: {},
          arrDoctorId: [],
          loading: false,
        });
      }
    } catch (e) {
      console.error("Failed to load specialty detail:", e);
      this.setState({ loading: false });
    }
  };

  handleOnchangeSelect = async (event) => {
    const id = this.props.match?.params?.id;
    const location = event.target.value;
    this.setState({ selectedLocation: location });
    if (!id) return;

    try {
      const res = await getAllDetailSpecialtyById({
        id,
        location,
        lang: this.props.language,
      });
      if (res && res.errCode === 0) {
        const data = res.data || {};
        const arrDoctorId = [];
        if (data && !_.isEmpty(data) && Array.isArray(data.doctorSpecialty)) {
          const sorted = [...data.doctorSpecialty].sort(
            (a, b) => a.doctorId - b.doctorId
          );
          sorted.forEach((item) => {
            if (item.doctorId) arrDoctorId.push(item.doctorId);
          });
        }
        this.setState({
          dataDetailSpecialty: data,
          arrDoctorId,
        });
      }
    } catch (e) {
      console.error("Failed to filter specialty doctors:", e);
    }
  };

  render() {
    const {
      arrDoctorId,
      dataDetailSpecialty,
      listProvince,
      selectedLocation,
      loading,
      expandedDesc,
    } = this.state;
    const { language } = this.props;
    const isVi = language !== LANGUAGE.EN;

    const specialtyTitle =
      dataDetailSpecialty?.specialtyData?.length > 0
        ? dataDetailSpecialty.specialtyData[0].name
        : isVi
        ? "Chi tiết chuyên khoa"
        : "Specialty Detail";
    const descHtml =
      dataDetailSpecialty?.specialtyMarkdown?.length > 0
        ? dataDetailSpecialty.specialtyMarkdown[0].contentHTML
        : "";

    return (
      <div className="detail-specialty-container">
        <HomeHeader isShowBanner={false} />

        {/* Breadcrumb Bar */}
        <div className="ds-breadcrumb-strip">
          <div className="ds-container ds-breadcrumb-row">
            <nav className="ds-breadcrumb" aria-label="Breadcrumb">
              <Link to="/home">
                <Home size={13} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </Link>
              <ChevronRight size={13} className="sep" />
              <Link to="/specialty">
                <span>{isVi ? "Chuyên khoa" : "Specialties"}</span>
              </Link>
              <ChevronRight size={13} className="sep" />
              <span className="current">{specialtyTitle}</span>
            </nav>

            <Link to="/specialty" className="btn-ds-back">
              <ArrowLeft size={14} />
              <span>{isVi ? "Tất cả chuyên khoa" : "All Specialties"}</span>
            </Link>
          </div>
        </div>

        {/* Calm Sage Mist Editorial Hero */}
        <section className="ds-hero">
          <div className="ds-container">
            <div className="ds-hero-top">
              <span className="ds-script-tagline">
                {isVi ? "Chuyên khoa Life Care" : "Life Care Specialty"}
              </span>
              <h1>{specialtyTitle}</h1>
              <div className="ds-hero-pills">
                <span className="ds-pill">
                  <Users size={14} />
                  <span>
                    {isVi
                      ? `${arrDoctorId.length} bác sĩ chuyên khoa`
                      : `${arrDoctorId.length} specialist${
                          arrDoctorId.length === 1 ? "" : "s"
                        }`}
                  </span>
                </span>
                <span className="ds-pill">
                  <Stethoscope size={14} />
                  <span>
                    {isVi
                      ? "Đặt lịch khám trực tuyến miễn phí"
                      : "Free online consultation booking"}
                  </span>
                </span>
              </div>
            </div>

            {descHtml && (
              <div className="ds-description-card">
                <div
                  className={`ds-markdown-body ${
                    expandedDesc ? "is-expanded" : "is-clamped"
                  }`}
                  dangerouslySetInnerHTML={{ __html: descHtml }}
                />
                <button
                  type="button"
                  className="btn-toggle-desc"
                  onClick={() =>
                    this.setState((prev) => ({
                      expandedDesc: !prev.expandedDesc,
                    }))
                  }
                >
                  <span>
                    {expandedDesc
                      ? isVi
                        ? "Thu gọn giới thiệu"
                        : "Show less"
                      : isVi
                      ? "Xem đầy đủ giới thiệu chuyên khoa"
                      : "Read full specialty overview"}
                  </span>
                  {expandedDesc ? (
                    <ChevronUp size={15} />
                  ) : (
                    <ChevronDown size={15} />
                  )}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Main Doctor Directory */}
        <main className="ds-container ds-main">
          {/* Filter Bar */}
          <div className="ds-toolbar">
            <div className="ds-toolbar-left">
              <h2>
                {isVi
                  ? `Đội ngũ bác sĩ ${specialtyTitle}`
                  : `${specialtyTitle} Specialists`}
              </h2>
              <p>
                {isVi
                  ? "Chọn khung giờ trống trực tiếp bên cạnh từng bác sĩ để đặt khám nhanh."
                  : "Pick an available slot directly beside any specialist to book."}
              </p>
            </div>

            {listProvince && listProvince.length > 0 && (
              <div className="ds-location-filter">
                <MapPin size={15} className="loc-ic" />
                <select
                  value={selectedLocation}
                  onChange={this.handleOnchangeSelect}
                  className="ds-location-select"
                  aria-label={isVi ? "Lọc theo khu vực" : "Filter by location"}
                >
                  {listProvince.map((item, index) => (
                    <option key={index} value={item.keyMap}>
                      {isVi ? item.valueVi : item.valueEn}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {loading ? (
            <div className="ds-state-card">
              <Loader2 size={28} className="ds-spin" />
              <p>
                {isVi
                  ? "Đang tải thông tin chuyên khoa và bác sĩ..."
                  : "Loading specialty details and specialists..."}
              </p>
            </div>
          ) : !dataDetailSpecialty || !dataDetailSpecialty.id ? (
            <div className="ds-state-card">
              <div className="state-ic">
                <Info size={24} />
              </div>
              <h3>
                {isVi
                  ? "Chuyên khoa không tồn tại hoặc chưa được cập nhật dữ liệu."
                  : "This specialty was not found or has no data yet."}
              </h3>
              <Link to="/specialty" className="btn-ds-primary">
                {isVi ? "Quay lại danh sách chuyên khoa" : "Browse Specialties"}
              </Link>
            </div>
          ) : arrDoctorId.length === 0 ? (
            <div className="ds-state-card">
              <div className="state-ic">
                <Users size={24} />
              </div>
              <h3>
                {isVi
                  ? "Hiện chưa có bác sĩ nào thuộc chuyên khoa này tại khu vực đã chọn."
                  : "No specialists available in the selected location."}
              </h3>
              <button
                type="button"
                className="btn-ds-primary"
                onClick={() =>
                  this.handleOnchangeSelect({ target: { value: "ALL" } })
                }
              >
                {isVi ? "Xem tất cả khu vực" : "Show All Locations"}
              </button>
            </div>
          ) : (
            <div className="ds-doctor-list">
              {arrDoctorId.map((doctorId) => (
                <article className="each-doctor" key={doctorId}>
                  <div className="dt-content-left">
                    <ProfileDoctor
                      doctorId={doctorId}
                      isShowDescriptionDoctor={true}
                      isShowLinkDetail={true}
                      isShowPrice={true}
                    />
                  </div>
                  <div className="dt-content-right">
                    <div className="doctor-schedule">
                      <DoctorSchedule doctorIdFromParent={doctorId} />
                    </div>
                    <div className="doctor-extra-infor">
                      <DoctorExtraInfor doctorIdFromParent={doctorId} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </main>

        <HomeFooter />
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default connect(mapStateToProps)(DetailSpecialty);
