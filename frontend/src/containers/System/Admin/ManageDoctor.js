import React, { Component } from "react";
import { connect } from "react-redux";
import { FileText, Info, Plus, Save, Stethoscope } from "lucide-react";
import * as actions from "../../../store/actions";
import MarkdownIt from "markdown-it";
import MdEditor from "react-markdown-editor-lite";
import "react-markdown-editor-lite/lib/index.css";
import Select from "react-select";
import { CRUD_ACTION, LANGUAGE } from "../../../utils";
import "./ManageDoctor.scss";
import { getDetailDoctorByIdServices } from "../../../services/doctorServices";
import DraftNotice from "../../../components/draft/DraftNotice";
import { FormDraft, pickFields } from "../../../utils/formDraft";

const mdParser = new MarkdownIt(/* Markdown-it options */);

const LIFECARE_SELECT_THEME = (theme) => ({
  ...theme,
  borderRadius: 8,
  colors: {
    ...theme.colors,
    primary: "#0f766e",
    primary75: "#0d9488",
    primary50: "#ccfbf1",
    primary25: "#e8f7f3",
  },
});

const DRAFT_FIELDS = ["contentMarkdown", "contentHTML", "description", "nameClinic", "addressClinic", "note", "selectedPrice", "selectedPayment", "selectedProvince", "selectedSpecialty"];

class ManageDoctor extends Component {
  constructor(props) {
    super(props);
    this.draft = new FormDraft("doctor");
    this.state = {
      // doctorId: 0, save infor to markdown table
      contentMarkdown: "",
      contentHTML: "",
      selectedOption: "",
      description: "",
      arrAllDoctor: [],
      hasOldData: false,
      lang: "",

      // save to doctor_infor tabel
      listPrice: [],
      listPayment: [],
      listProvince: [],
      listSpecialty: [],

      selectedPrice: "",
      selectedPayment: "",
      selectedProvince: "",
      selectedSpecialty: "",

      nameClinic: "",
      addressClinic: "",
      note: "",

      arrAllPrice: [],
      arrAllPayment: [],
      arrAllProvince: [],
    };
  }

  componentDidMount() {
    this.props.getAllDoctor();
    this.props.fetchAllRequireDoctorInforStart({ lang: this.props.language });
  }
  openDraft = (id) => {
    const restored = this.draft.start(id, pickFields(this.state, DRAFT_FIELDS));
    this.setState({ ...(restored ? restored.data : {}), draftAt: restored ? restored.at : null });
  };

  discardDraft = () => this.setState({ ...this.draft.discard(), draftAt: null });

  componentDidUpdate(prevProps, prevState, snapshot) {
    this.draft.keep(pickFields(this.state, DRAFT_FIELDS));
    if (prevProps.listAllDoctorRedux !== this.props.listAllDoctorRedux) {
      let dataSelect = this.buildDataInputSelect(
        this.props.listAllDoctorRedux,
        "USERS"
      );
      this.setState({
        arrAllDoctor: dataSelect,
      });
    }
    if (
      prevProps.listRequireDoctorInforRedux !==
      this.props.listRequireDoctorInforRedux
    ) {
      let { resPrice, resPayment, resProvince, resSpecialty } =
        this.props.listRequireDoctorInforRedux;
      let dataSelectPrice = this.buildDataInputSelect(resPrice, "PRICE");
      let dataSelectPayment = this.buildDataInputSelect(resPayment, "PAYMENT");
      let dataSelectProvince = this.buildDataInputSelect(
        resProvince,
        "PROVINCE"
      );
      let dataSelectSpecialty = this.buildDataInputSelect(
        resSpecialty,
        "SPECIALTY"
      );
      this.setState({
        arrAllPrice: dataSelectPrice,
        arrAllPayment: dataSelectPayment,
        arrAllProvince: dataSelectProvince,
        listSpecialty: dataSelectSpecialty,
      });
    }
    if (prevProps.language !== this.props.language) {
      let dataSelect = this.buildDataInputSelect(
        this.props.listAllDoctorRedux,
        "USERS"
      );
      let { resPrice, resPayment, resProvince } =
        this.props.listRequireDoctorInforRedux;
      let dataSelectPrice = this.buildDataInputSelect(resPrice, "PRICE");
      let dataSelectPayment = this.buildDataInputSelect(resPayment, "PAYMENT");
      let dataSelectProvince = this.buildDataInputSelect(
        resProvince,
        "PROVINCE"
      );
      this.setState({
        arrAllDoctor: dataSelect,
        arrAllPrice: dataSelectPrice,
        arrAllPayment: dataSelectPayment,
        arrAllProvince: dataSelectProvince,
      });
      this.props.getAllDoctor();
      this.props.fetchAllRequireDoctorInforStart();
    }
  }
  handleEditorChange = ({ html, text }) => {
    this.setState({
      contentMarkdown: text,
      contentHTML: html,
    });
  };
  handleSaveContentMarkdown = () => {
    let { hasOldData } = this.state;
    this.props.saveInforDoctor({
      lang: this.props.language,
      contentHTML: this.state.contentHTML,
      contentMarkdown: this.state.contentMarkdown,
      description: this.state.description,
      doctorId: this.state.selectedOption.value,
      action: hasOldData === true ? CRUD_ACTION.UPDATE : CRUD_ACTION.CREATE,

      selectedPrice: this.state.selectedPrice.value,
      selectedPayment: this.state.selectedPayment.value,
      selectedProvince: this.state.selectedProvince.value,
      nameClinic: this.state.nameClinic,
      addressClinic: this.state.addressClinic,
      note: this.state.note,
      specialtyId: this.state.selectedSpecialty.value,
    });
  };
  handleChangeSelect = async (selectedOption) => {
    this.draft.stop();
    this.setState({
      selectedOption,
    });
    let {
      arrAllPrice,
      arrAllPayment,
      arrAllProvince,
      listSpecialty,
    } = this.state;

    let res = await getDetailDoctorByIdServices(
      selectedOption.value,
      this.props.language
    );
    console.log("check res managedoctor", res);
    if (res && res.errCode === 0 && res.data && res.data.Markdown) {
      // console.log(" dataSelection", res.data)

      let markdown = res.data.Markdown;
      let addressClinic = "",
        nameClinic = "",
        note = "",
        selectedPrice = "",
        selectedPayment = "",
        selectedProvince = "",
        selectedSpecialty = "",
        specialtyId = "",
        priceId = "",
        paymentId = "",
        provinceId = "";
      if (res.data.Doctor_Infor) {
        addressClinic = res.data.Doctor_Infor.addressClinic;
        nameClinic = res.data.Doctor_Infor.nameClinic;
        note = res.data.Doctor_Infor.note;
        priceId = res.data.Doctor_Infor.priceId;
        paymentId = res.data.Doctor_Infor.paymentId;
        provinceId = res.data.Doctor_Infor.provinceId;
        specialtyId = res.data.Doctor_Infor.specialtyId;

        selectedPrice = arrAllPrice.find((item) => {
          return item && item.value === priceId;
        });
        selectedPayment = arrAllPayment.find((item) => {
          return item && item.value === paymentId;
        });
        selectedProvince = arrAllProvince.find((item) => {
          return item && item.value === provinceId;
        });
        selectedProvince = arrAllProvince.find((item) => {
          return item && item.value === provinceId;
        });
        selectedSpecialty = listSpecialty.find((item) => {
          return item && item.value === specialtyId;
        });
      }
      this.setState({
        lang: markdown.lang,
        contentHTML: markdown.contentHTML,
        contentMarkdown: markdown.contentMarkdown,
        description: markdown.description,
        addressClinic: addressClinic,
        nameClinic: nameClinic,
        note: note,
        selectedPrice: selectedPrice,
        selectedPayment: selectedPayment,
        selectedProvince: selectedProvince,
        selectedSpecialty: selectedSpecialty,
        hasOldData: true,
      }, () => this.openDraft(selectedOption.value));
    } else {
      this.setState({
        lang: this.props.language,
        contentHTML: "",
        contentMarkdown: "",
        description: "",
        addressClinic: "",
        nameClinic: "",
        note: "",
        selectedPrice: "",
        selectedPayment: "",
        selectedProvince: "",
        selectedSpecialty: "",
        hasOldData: false,
      }, () => this.openDraft(selectedOption.value));
    }
  };
  handleChangeSelectDoctorInfor = async (selectedOption, name) => {
    let stateName = name.name;
    // console.log("stateName",stateName)
    let stateCopy = { ...this.state };
    stateCopy[stateName] = selectedOption;
    this.setState({
      ...stateCopy,
    });
  };
  handleOnChangeText = (event, id) => {
    let stateCopy = { ...this.state };
    stateCopy[id] = event.target.value;
    this.setState({
      ...stateCopy,
    });
  };
  buildDataInputSelect = (inputData, type) => {
    let result = [];
    let language = this.props.language;
    if (inputData && inputData.length > 0) {
      // console.log("inputData",inputData)
      if (type === "USERS") {
        inputData.map((item, index) => {
          let object = {};
          let labelEn = `${item.lastName} ${item.firstName}`;
          let labelVi = `${item.firstName} ${item.lastName}`;
          object.value = item.id;
          object.label = language === LANGUAGE.VI ? labelVi : labelEn;

          result.push(object);
        });
      }
      if (type === "PRICE") {
        inputData.map((item, index) => {
          let object = {};
          let labelEn = `${item.valueEn} USD `;
          let labelVi = `${item.valueVi}`;
          object.value = item.keyMap;
          object.label = language === LANGUAGE.VI ? labelVi : labelEn;

          result.push(object);
        });
      }
      if (type === "PAYMENT" || type === "PROVINCE") {
        inputData.map((item, index) => {
          let object = {};
          let labelEn = `${item.valueEn}`;
          let labelVi = `${item.valueVi}`;
          object.value = item.keyMap;
          object.label = language === LANGUAGE.VI ? labelVi : labelEn;

          result.push(object);
        });
      }
      if (type === "SPECIALTY") {
        inputData.map((item, index) => {
          let object = {};
          object.value = item.id;
          object.label = item.name;
          result.push(object);
        });
      }
    }
    return result;
  };
  render() {
    let { hasOldData } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;
    return (
      <div className="manage-doctor-container">
        <div className="md-shell">
          <div className="md-header-card">
            <div className="md-header-left">
              <div className="md-header-icon">
                <Stethoscope size={22} />
              </div>
              <div>
                <h2>
                  {isVi ? "Quản lý thông tin bác sĩ" : "Doctor Profile Management"}
                </h2>
                <p>
                  {isVi
                    ? "Cập nhật chuyên khoa, giá khám, mô tả ngắn và hồ sơ chuyên môn chi tiết của bác sĩ."
                    : "Manage specialist department, consultation fees, summary, and clinical biography."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => this.handleSaveContentMarkdown()}
              className={
                hasOldData === true
                  ? "btn btn-warning fw-bold md-save-btn"
                  : "btn btn-primary fw-bold md-save-btn"
              }
            >
              {hasOldData === true ? (
                <>
                  <Save size={15} />
                  <span>{isVi ? "Lưu thông tin" : "Save Changes"}</span>
                </>
              ) : (
                <>
                  <Plus size={15} />
                  <span>{isVi ? "Tạo thông tin" : "Create Profile"}</span>
                </>
              )}
            </button>
          </div>

          <div className="card shadow-sm md-form-card">
            <div className="card-body">
              <DraftNotice at={this.state.draftAt} onDiscard={this.discardDraft} en={!isVi} />
              {/* Chọn bác sĩ, Chuyên khoa & Mô tả */}
              <div className="row g-3 mb-3">
                <div className="col-md-5 d-flex flex-column gap-3">
                  <div>
                    <label className="form-label fw-bold md-label-ic">
                      <Stethoscope size={15} />
                      <span>{isVi ? "Chọn bác sĩ" : "Select Doctor"}</span>
                    </label>
                    <Select
                      value={this.state.selectedOption}
                      onChange={this.handleChangeSelect}
                      options={this.state.arrAllDoctor}
                      placeholder={isVi ? "Chọn bác sĩ..." : "Select a doctor..."}
                      theme={LIFECARE_SELECT_THEME}
                    />
                  </div>
                  <div>
                    <label className="form-label fw-bold">
                      {isVi ? "Chuyên khoa" : "Specialty"}
                    </label>
                    <Select
                      value={this.state.selectedSpecialty}
                      options={this.state.listSpecialty}
                      placeholder={isVi ? "Chọn chuyên khoa" : "Select specialty"}
                      onChange={this.handleChangeSelectDoctorInfor}
                      name="selectedSpecialty"
                      theme={LIFECARE_SELECT_THEME}
                    />
                  </div>
                </div>
                <div className="col-md-7">
                  <label className="form-label fw-bold md-label-ic">
                    <Info size={15} />
                    <span>{isVi ? "Thông tin giới thiệu" : "Short Introduction"}</span>
                  </label>
                  <textarea
                    className="form-control"
                    rows="5"
                    onChange={(event) =>
                      this.handleOnChangeText(event, "description")
                    }
                    value={this.state.description}
                    placeholder={
                      isVi
                        ? "Nhập mô tả ngắn về kinh nghiệm, thế mạnh chuyên môn của bác sĩ..."
                        : "Enter a brief clinical summary..."
                    }
                  ></textarea>
                </div>
              </div>

              {/* Thông số khám bệnh */}
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label fw-bold">
                    {isVi ? "Giá khám bệnh" : "Consultation Fee"}
                  </label>
                  <Select
                    value={this.state.selectedPrice}
                    onChange={this.handleChangeSelectDoctorInfor}
                    options={this.state.arrAllPrice}
                    name="selectedPrice"
                    placeholder={isVi ? "Chọn giá" : "Select price"}
                    theme={LIFECARE_SELECT_THEME}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold">
                    {isVi ? "Phương thức thanh toán" : "Payment Method"}
                  </label>
                  <Select
                    value={this.state.selectedPayment}
                    onChange={this.handleChangeSelectDoctorInfor}
                    options={this.state.arrAllPayment}
                    name="selectedPayment"
                    placeholder={isVi ? "Chọn phương thức" : "Select payment"}
                    theme={LIFECARE_SELECT_THEME}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold">
                    {isVi ? "Tỉnh thành" : "Province / City"}
                  </label>
                  <Select
                    value={this.state.selectedProvince}
                    onChange={this.handleChangeSelectDoctorInfor}
                    options={this.state.arrAllProvince}
                    name="selectedProvince"
                    placeholder={isVi ? "Chọn tỉnh thành" : "Select province"}
                    theme={LIFECARE_SELECT_THEME}
                  />
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <label className="form-label fw-bold">
                    {isVi ? "Nơi khám (tuỳ chọn)" : "Clinic Room (optional)"}
                  </label>
                  <input
                    type="text"
                    onChange={(event) =>
                      this.handleOnChangeText(event, "nameClinic")
                    }
                    value={this.state.nameClinic}
                    className="form-control"
                    placeholder={
                      isVi
                        ? "Ví dụ: Khu khám tự nguyện, tầng 2"
                        : "e.g., Floor 2 Outpatient Wing"
                    }
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold">
                    {isVi ? "Địa chỉ nơi khám (tuỳ chọn)" : "Clinic Address (optional)"}
                  </label>
                  <input
                    type="text"
                    onChange={(event) =>
                      this.handleOnChangeText(event, "addressClinic")
                    }
                    value={this.state.addressClinic}
                    className="form-control"
                    placeholder={
                      isVi
                        ? "Để trống nếu dùng địa chỉ bệnh viện"
                        : "Leave blank to use hospital address"
                    }
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-bold">
                    {isVi ? "Ghi chú" : "Notes"}
                  </label>
                  <input
                    type="text"
                    onChange={(event) =>
                      this.handleOnChangeText(event, "note")
                    }
                    value={this.state.note}
                    className="form-control"
                    placeholder={isVi ? "Nhập ghi chú" : "Enter notes"}
                  />
                </div>
              </div>

              {/* Markdown Editor */}
              <div className="manage-doctor-editor mb-3">
                <label className="form-label fw-bold mb-2 md-label-ic">
                  <FileText size={15} />
                  <span>{isVi ? "Nội dung chi tiết & Quá trình công tác" : "Detailed Clinical Biography"}</span>
                </label>
                <MdEditor
                  style={{ height: "400px" }}
                  renderHTML={(text) => mdParser.render(text)}
                  onChange={this.handleEditorChange}
                  value={this.state.contentMarkdown}
                  placeholder={
                    isVi
                      ? "Nhập nội dung chi tiết về bác sĩ..."
                      : "Enter detailed biography..."
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    language: state.app.language,
    listAllDoctorRedux: state.admin.listAllDoctor,
    listRequireDoctorInforRedux: state.admin.listAllRequireDoctorInfor,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    getAllDoctor: () => dispatch(actions.getAllDoctor()),
    saveInforDoctor: (data) => dispatch(actions.saveDetailInforDoctor(data)),
    fetchAllRequireDoctorInforStart: (data) =>
      dispatch(actions.fetchAllRequireDoctorInforStart(data)),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(ManageDoctor);
