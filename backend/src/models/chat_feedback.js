"use strict";
/** Đánh giá 👍/👎 của người dùng đối với câu trả lời của Trợ lý AI Life Care. */
module.exports = (sequelize, DataTypes) => {
  const ChatFeedback = sequelize.define(
    "ChatFeedback",
    {
      sessionId: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: "session_id",
      },
      userId: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "user_id",
      },
      rating: {
        type: DataTypes.TINYINT,
        allowNull: false,
      },
      userMessage: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "user_message",
      },
      botMessage: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "bot_message",
      },
      comment: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      modelUsed: {
        type: DataTypes.STRING(80),
        allowNull: true,
        field: "model_used",
      },
    },
    { tableName: "chat_feedbacks" }
  );
  return ChatFeedback;
};
