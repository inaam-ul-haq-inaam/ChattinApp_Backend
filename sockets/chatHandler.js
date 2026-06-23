const db = require("../config/db");
const jwt = require("jsonwebtoken");

module.exports = function (io) {
  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const verified = jwt.verify(token, "my_secret_key");
        const userId = verified.userId;
        if (userId) {
          socket.join(`user_${userId}`);
          console.log(`Socket ${socket.id} joined global room: user_${userId}`);

          // Auto mark all pending messages as received since the user is now online
          db.promise()
            .query("SELECT id FROM messages WHERE receiver_id = ? AND status = 'sent'", [userId])
            .then(([rows]) => {
              if (rows && rows.length > 0) {
                const messageIds = rows.map((r) => r.id);
                return db.promise()
                  .query("UPDATE messages SET status = 'received' WHERE id IN (?)", [messageIds])
                  .then(() => {
                    io.emit("message_status_updated", { messageIds, status: "received" });
                  });
              }
            })
            .catch((err) => console.error("Error auto-marking messages delivered:", err));
        }
      } catch (e) {
        console.error("Socket token verification failed");
      }
    }

    socket.on("join_conversation", (conversationId) => {
      socket.join(`conversation_${conversationId}`);
      console.log(`User joined conversation: ${conversationId}`);
    });

    socket.on("delete_for_me", async ({ messageIds, userXid }) => {
      try {
        const values = messageIds.map((id) => [userXid, id]);
        if (values.length > 0) {
          await db.promise().query("INSERT IGNORE INTO deleted_messages (user_id, message_id) VALUES ?", [values]);
        }
        socket.emit("delete_for_me_success", { messageIds });
      } catch (error) {
        console.error("Error in delete_for_me socket handler:", error);
        socket.emit("delete_for_me_error", { error: error.message });
      }
    });

    socket.on("delete_for_everyone", async ({ messageIds, conversationId }) => {
      try {
        if (messageIds.length > 0) {
          await db.promise().query("DELETE FROM messages WHERE id IN (?)", [messageIds]);
          io.to(`conversation_${conversationId}`).emit("messages_deleted", { messageIds });
        }
      } catch (error) {
        console.error("Error in delete_for_everyone socket handler:", error);
        socket.emit("delete_for_everyone_error", { error: error.message });
      }
    });

    socket.on("mark_as_delivered", async ({ messageIds }) => {
      try {
        if (messageIds && messageIds.length > 0) {
          await db.promise().query("UPDATE messages SET status = 'received' WHERE id IN (?)", [messageIds]);
          // We broadcast to all users so the sender can update the UI
          io.emit("message_status_updated", { messageIds, status: "received" });
        }
      } catch (error) {
        console.error("Error updating message status:", error);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });
};
