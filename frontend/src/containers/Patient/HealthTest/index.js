import React, { useState } from "react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import TestList from "./TestList";
import TestRunner from "./TestRunner";
import TestResult from "./TestResult";
import "./HealthTest.scss";

const AppQuestion = () => {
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
