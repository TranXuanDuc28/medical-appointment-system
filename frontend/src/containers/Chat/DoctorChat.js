import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Stethoscope } from "lucide-react";
import useRealtimeChat from "../../hooks/useRealtimeChat";
import MedicalSummaryModal from "../System/Doctor/MedicalSummaryModal";
import ChatWorkspace from "./shared/ChatWorkspace";
import { getDisplayName } from "./shared/chatUtils";
import { getChatCopy } from "./chatI18n";

export default function DoctorChat() {
  const user = useSelector((state) => state.user.userInfo);
  const language = useSelector((state) => state.app.language);
  const t = getChatCopy(language);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);

  const chat = useRealtimeChat({
    user,
    mode: "staff",
    messagesCopy: t,
  });

  if (!user) return null;

  const isDoctor = user.roleId === "R2";
  const selectedPeer = chat.selectedPeer;

  return (
    <>
      <ChatWorkspace
        chat={chat}
        currentUser={user}
        language={language}
        t={t}
        sidebarTitle={t.staffTitle}
        searchPlaceholder={t.staffSearchPh}
        contactsTabLabel={isDoctor ? t.tabDoctorContacts : t.tabAdminContacts}
        emptyConversationsHint={t.noConversationsStaffHint}
        defaultTab="conversations"
        welcomeTitle={t.selectPromptStaffTitle}
        welcomeSub={t.selectPromptStaffSub}
        statContactsLabel={t.statStaffContacts}
        quickReplies={isDoctor ? t.doctorQuickReplies : []}
        fileInputId="dc-file-input"
        headerAction={
          isDoctor && selectedPeer ? (
            <button
              type="button"
              className="cw-header-chip is-ai"
              onClick={() => setIsSummaryOpen(true)}
            >
              <Sparkles size={14} />
              <span>{t.btnAiSummary}</span>
            </button>
          ) : null
        }
        partnerAction={
          isDoctor && selectedPeer ? (
            <button
              type="button"
              className="cw-action-btn is-ai"
              onClick={() => setIsSummaryOpen(true)}
            >
              <Sparkles size={15} />
              <span>{t.btnAiSummary}</span>
            </button>
          ) : null
        }
        selfAction={
          isDoctor ? (
            <Link to="/doctor/queue" className="cw-action-btn is-blue">
              <Stethoscope size={15} />
              <span>{t.btnGoQueue}</span>
              <ArrowRight size={14} />
            </Link>
          ) : null
        }
      />

      {isDoctor && selectedPeer && (
        <MedicalSummaryModal
          isOpenModal={isSummaryOpen}
          dataModal={{
            patientId: selectedPeer.id,
            patientName: getDisplayName(selectedPeer),
          }}
          closeSummaryModal={() => setIsSummaryOpen(false)}
        />
      )}
    </>
  );
}
