// ─── ChatRepository ───────────────────────────────────────────────────────────
// Toda la lógica de Firestore para tickets de soporte y ratings vive aquí.
// SupportChatScreen y TicketsScreen solo llaman funciones de este repositorio.

import { db } from '../config/firebaseConfig';
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { COLLECTIONS } from '../config/constants';

/**
 * Crea un nuevo ticket de soporte en Firestore.
 *
 * @param {object} ticketData
 * @param {string} ticketData.userId
 * @param {string} ticketData.userEmail
 * @param {string[]} ticketData.messages  - Array de { role, text, timestamp }
 * @param {string} ticketData.status      - 'open' | 'escalated' | 'closed'
 * @returns {Promise<string>} docId del ticket creado
 */
const createTicket = async (ticketData) => {
  const ref = await addDoc(collection(db, COLLECTIONS.CHATS), {
    ...ticketData,
    createdAt: serverTimestamp(),
  });
  return ref.id;
};

/**
 * Obtiene todos los tickets de un usuario (one-time fetch).
 *
 * @param {string} userId
 * @returns {Promise<object[]>} array de tickets ordenados por fecha desc
 */
const getTicketsByUser = async (userId) => {
  const q = query(
    collection(db, COLLECTIONS.CHATS),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

/**
 * Guarda la calificación del usuario para una sesión de chat.
 *
 * @param {object} ratingData
 * @param {string} ratingData.userId
 * @param {number} ratingData.rating   - 1–5
 * @param {string} [ratingData.chatId]
 * @returns {Promise<void>}
 */
const saveRating = async (ratingData) => {
  await addDoc(collection(db, COLLECTIONS.RATINGS), {
    ...ratingData,
    createdAt: serverTimestamp(),
  });
};

export const ChatRepository = {
  createTicket,
  getTicketsByUser,
  saveRating,
};
