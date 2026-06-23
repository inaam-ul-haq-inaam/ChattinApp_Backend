const db = require("../config/db");

// create conversation
const createConversation = async (req, res) => {
  const { friendXid } = req.body;
  const userId = req.user ? req.user.userId : null;

  if (!friendXid) {
    return res.status(400).json({
      success: false,
      message: "Please provide friend's xID",
    });
  }

  try {
    const id1 = parseInt(userId);
    const id2 = parseInt(friendXid);

    const smallerId = id1 < id2 ? id1 : id2;
    const largerId = id1 > id2 ? id1 : id2;
    const conversationId = `con_${smallerId}_${largerId}`;

    const [existingCon] = await db
      .promise()
      .query(
        "SELECT conversation_id FROM conversations WHERE conversation_id = ?",
        [conversationId]
      );

    if (existingCon.length > 0) {
      await db.promise().query(
        "DELETE FROM deleted_conversations WHERE user_id = ? AND conversation_id = ?",
        [userId, conversationId]
      );

      return res.status(200).json({
        success: true,
        message: "Conversation already exists",
        conversation_id: conversationId,
      });
    }

    const insertQuery = `
      INSERT INTO conversations (conversation_id, user_one_id, user_two_id) 
      VALUES (?, ?, ?)
    `;

    await db
      .promise()
      .query(insertQuery, [conversationId, smallerId, largerId]);

    res.status(201).json({
      success: true,
      message: "Conversation created successfully",
      conversation_id: conversationId,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// get message
const getMessages = async (req, res) => {
  const { conversationId } = req.params;
  const userId = req.user ? req.user.userId : null;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access",
    });
  }

  try {
    const query = `
      SELECT m.id, m.conversation_id, m.sender_id, m.receiver_id, m.message_text, m.message_type, m.local_id, m.status, m.created_at 
      FROM messages m
      LEFT JOIN deleted_messages dm ON dm.message_id = m.id AND dm.user_id = ?
      WHERE m.conversation_id = ? AND dm.message_id IS NULL
      ORDER BY m.created_at ASC
    `;

    const [messages] = await db.promise().query(query, [userId, conversationId]);

    res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// delete conversation
const deleteConversation = async (req, res) => {
  const { conversationId } = req.params;
  const userId = req.user ? req.user.userId : null;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access",
    });
  }

  try {
    // 1. Hide the conversation entirely for this user
    await db.promise().query(
      "INSERT INTO deleted_conversations (user_id, conversation_id) VALUES (?, ?)",
      [userId, conversationId]
    );

    // 2. Hide all existing messages in this conversation for this user
    const insertMessagesQuery = `
      INSERT INTO deleted_messages (message_id, user_id)
      SELECT m.id, ? FROM messages m
      LEFT JOIN deleted_messages dm ON dm.message_id = m.id AND dm.user_id = ?
      WHERE m.conversation_id = ? AND dm.message_id IS NULL
    `;
    await db.promise().query(insertMessagesQuery, [userId, userId, conversationId]);

    res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// get conversations
const getConversations = async (req, res) => {
  const userId = req.user ? req.user.userId : null;

  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access",
    });
  }

  try {
    const query = `
      SELECT 
        c.conversation_id,
        c.user_one_id,
        c.user_two_id,
        c.created_at as conversation_created_at,
        CASE 
          WHEN c.user_one_id = ? THEN u2.username
          ELSE u1.username
        END as other_user_name,
        CASE 
          WHEN c.user_one_id = ? THEN u2.xid
          ELSE u1.xid
        END as other_user_xid,
        (
          SELECT m.message_text 
          FROM messages m
          LEFT JOIN deleted_messages dm ON dm.message_id = m.id AND dm.user_id = ?
          WHERE m.conversation_id = c.conversation_id AND dm.message_id IS NULL
          ORDER BY m.created_at DESC 
          LIMIT 1
        ) as last_message,
        (
          SELECT m.created_at 
          FROM messages m
          LEFT JOIN deleted_messages dm ON dm.message_id = m.id AND dm.user_id = ?
          WHERE m.conversation_id = c.conversation_id AND dm.message_id IS NULL
          ORDER BY m.created_at DESC 
          LIMIT 1
        ) as last_message_time
      FROM conversations c
      JOIN users u1 ON c.user_one_id = u1.xid
      JOIN users u2 ON c.user_two_id = u2.xid
      LEFT JOIN deleted_conversations dc ON dc.conversation_id = c.conversation_id AND dc.user_id = ?
      WHERE (c.user_one_id = ? OR c.user_two_id = ?) AND dc.id IS NULL
      ORDER BY (SELECT MAX(created_at) FROM messages WHERE conversation_id = c.conversation_id) DESC
    `;

    const [conversations] = await db
      .promise()
      .query(query, [userId, userId, userId, userId, userId, userId, userId, userId, userId]);

    res.status(200).json({
      success: true,
      conversations: conversations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// send message
const sendMessage = async (req, res) => {
  const { conversationId, receiverId, messageText, localId, messageType } = req.body;
  const senderId = req.user.userId;

  if (!conversationId || !receiverId || !messageText) {
    return res.status(400).json({
      success: false,
      message: "Please provide conversationId, receiverId, and messageText",
    });
  }

  try {
    const [result] = await db
      .promise()
      .query(
        "INSERT INTO messages (conversation_id, sender_id, receiver_id, message_text, message_type, local_id, status) VALUES (?, ?, ?, ?, ?, ?, 'sent')",
        [conversationId, senderId, receiverId, messageText, messageType || 'text', localId || null]
      );

    const newMessage = {
      id: result.insertId,
      conversation_id: conversationId,
      sender_id: senderId,
      receiver_id: receiverId,
      message_text: messageText,
      message_type: messageType || 'text',
      local_id: localId || null,
      status: "sent",
      created_at: new Date(),
    };

    // Un-delete conversation for both sender and receiver so they see the new message
    await db.promise().query(
      "DELETE FROM deleted_conversations WHERE conversation_id = ? AND (user_id = ? OR user_id = ?)",
      [conversationId, senderId, receiverId]
    );

    req.io.to(`conversation_${conversationId}`).emit("new_message", newMessage);
    req.io.to(`user_${receiverId}`).emit("new_message_global", newMessage);

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: newMessage,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createConversation,
  getMessages,
  getConversations,
  sendMessage,
  deleteConversation,
};
