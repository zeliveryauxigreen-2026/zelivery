const OWNER_WHATSAPP = import.meta.env.VITE_OWNER_WHATSAPP as string;
const APPROVE_TOKEN  = import.meta.env.VITE_APPROVE_TOKEN as string;

export function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const full   = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${full}`;
}

export interface DelivererNotificationData {
  name:      string;
  phone:     string;
  email:     string;
  address:   string;
  workHours: string;
  avatarUrl: string;
  userId:    string;
}

export async function sendDelivererApprovalWhatsApp(data: DelivererNotificationData): Promise<void> {
  try {
    const approveUrl =
      `https://csnzrqrnmvunejdiiksg.supabase.co/functions/v1/approve-deliverer` +
      `?userId=${data.userId}&token=${APPROVE_TOKEN}`;

    const message = [
      '🚴 *NOVO ENTREGADOR — ZELIVERY*',
      '',
      `👤 *Nome:* ${data.name}`,
      `📱 *WhatsApp:* ${data.phone}`,
      `📧 *Email:* ${data.email}`,
      `📍 *Endereço:* ${data.address}`,
      `🕐 *Horários:* ${data.workHours}`,
      '',
      '👇 *Toque para APROVAR:*',
      approveUrl,
    ].join('\n');

    // Monta link wa.me — sempre abre independente de Edge Function
    const rawNumber  = (OWNER_WHATSAPP || '5566999917102').replace(/\D/g, '');
    const fullNumber = rawNumber.startsWith('55') ? rawNumber : `55${rawNumber}`;
    const waUrl      = `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;

    // Abre WhatsApp do dono com mensagem e link de aprovação prontos
    // Entregador só precisa tocar em Enviar
    window.open(waUrl, '_blank');

  } catch {
    // Não bloquear cadastro
  }
}