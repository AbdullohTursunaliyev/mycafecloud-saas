import { ElMessageBox } from 'element-plus'

/**
 * Tugatuvchi (destructive) amal uchun oddiy tasdiqlash dialogi.
 * Foydalanuvchi "Bekor qilish" bossa, Promise reject qiladi —
 * chaqiruvchi try/catch bilan jim yutib yuborishi kifoya.
 */
export async function confirmDestructive(message, options = {}) {
  const {
    title = 'Tasdiqlash',
    confirmButtonText = 'Davom etish',
    cancelButtonText = 'Bekor qilish',
    type = 'warning',
  } = options

  return ElMessageBox.confirm(message, title, {
    confirmButtonText,
    cancelButtonText,
    type,
    closeOnClickModal: false,
    closeOnPressEscape: true,
    draggable: false,
  })
}

/**
 * Tenantga ta'sir qiluvchi xavfli amallar uchun ikki bosqichli tasdiqlash:
 * foydalanuvchi tenant nomini aynan terib ko'rsatishi shart.
 *
 * Element Plus prompt validator bilan keladi — ism mos kelmasa, OK tugma
 * ishlamaydi va Promise resolve bo'lmaydi.
 */
export async function confirmTypedName(expectedName, options = {}) {
  const {
    title = 'Tasdiqlash',
    message = `«${expectedName}» nomini tasdiqlash uchun aynan shu nomni kiriting`,
    confirmButtonText = 'Tasdiqlash',
    cancelButtonText = 'Bekor qilish',
    inputErrorMessage = 'Klub nomi mos kelmadi',
  } = options

  return ElMessageBox.prompt(message, title, {
    confirmButtonText,
    cancelButtonText,
    inputPlaceholder: expectedName,
    inputValidator: (value) => (value || '').trim() === expectedName
      ? true
      : inputErrorMessage,
    closeOnClickModal: false,
    closeOnPressEscape: true,
    draggable: false,
    type: 'warning',
  })
}
