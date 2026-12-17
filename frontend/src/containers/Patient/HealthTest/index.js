import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import TestList from "./TestList";
import TestRunner from "./TestRunner";
import TestResult from "./TestResult";
import { LANGUAGE } from "../../../utils";
import "./HealthTest.scss";

const AppQuestion = () => {
  const language = useSelector((state) => state.app.language);
  const isVi = language !== LANGUAGE.EN;
  const [stage, setStage] = useState("list"); // list | runner | result
  const [selectedTest, setSelectedTest] = useState(null); // { id, testKey, title, recommendedSpecialty }
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);

  const handleStartTest = (test) => {
    setSelectedTest(test);
    setAnswers([]);
    setResult(null);
    setStage("runner");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleComplete = (userAnswers) => {
    setAnswers(userAnswers);
    setResult(null);
    setStage("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRestart = () => {
    setAnswers([]);
    setResult(null);
    setStage("runner");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToList = () => {
    setAnswers([]);
    setResult(null);
    setStage("list");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="health-test-page">
      <HomeHeader isShowBanner={false} />
      <div className="ht-breadcrumb-strip">
        <div className="ht-breadcrumb-inner">
          <nav className="ht-breadcrumb" aria-label="Breadcrumb">
            <Link to="/home">
              <Home size={13} />
              <span>{isVi ? "Trang chủ" : "Home"}</span>
            </Link>
            <ChevronRight size={13} className="sep" />
            <Link to="/handbook">
              <span>{isVi ? "Sống khỏe" : "Wellness"}</span>
            </Link>
            <ChevronRight size={13} className="sep" />
            <span className="current">
              {selectedTest?.title && stage !== "list"
                ? selectedTest.title
                : isVi
                ? "Đánh giá sức khỏe"
                : "Health Assessment"}
            </span>
          </nav>
        </div>
      </div>
      <main className="health-test-main">
        {stage === "list" && <TestList onStartTest={handleStartTest} />}
        {stage === "runner" && selectedTest && (
          <TestRunner
            testId={selectedTest.id}
            initialTitle={selectedTest.title}
            onComplete={handleComplete}
            onBack={handleBackToList}
          />
        )}
        {stage === "result" && selectedTest && (
          <TestResult
            testId={selectedTest.id}
            testKey={selectedTest.testKey}
            testTitle={selectedTest.title}
            recommendedSpecialty={selectedTest.recommendedSpecialty}
            answers={answers}
            result={result}
            setResult={setResult}
            onRestart={handleRestart}
            onBackToHome={handleBackToList}
          />
        )}
      </main>
      <HomeFooter />
    </div>
  );
};

export default AppQuestion;
