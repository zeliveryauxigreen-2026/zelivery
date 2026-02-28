// Número do dono do Zelivery (WhatsApp)
// Colocar no .env: VITE_OWNER_WHATSAPP=5563999999999
const OWNER_WHATSAPP = import.meta.env.VITE_OWNER_WHATSAPP as string;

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
    // Monta a mensagem
    const message = [
      '🚴 *NOVO ENTREGADOR CADASTRADO — ZELIVERY*',
      '',
      `👤 *Nome:* ${data.name}`,
      `📱 *WhatsApp:* ${data.phone}`,
      `📧 *Email:* ${data.email}`,
      `📍 *Endereço:* ${data.address}`,
      `🕐 *Horários:* ${data.workHours}`,
      '',
      '✅ *Para aprovar*, acesse o Supabase:',
      `UPDATE users SET approved = true WHERE id = '${data.userId}';`,
      '',
      '⚠️ Solicite CNH (ou RG) e comprovante de residência por este WhatsApp.',
    ].join('\n');

    // OPÇÃO A: CallMeBot API (gratuita, precisa de cadastro em callmebot.com)
    // O dono deve enviar uma msg para @callmebot_txtbot no Telegram primeiro
    const apiKey = import.meta.env.VITE_CALLMEBOT_APIKEY as string;

    if (apiKey && OWNER_WHATSAPP) {
      const url = `https://api.callmebot.com/whatsapp.php?` +
        `phone=${OWNER_WHATSAPP}` +
        `&text=${encodeURIComponent(message)}` +
        `&apikey=${apiKey}`;

      const response = await fetch(url);
      if (response.ok) {
        console.log('✅ Notificação WhatsApp enviada via CallMeBot');
      } else {
        throw new Error('CallMeBot API error');
      }
      return;
    }

    // OPÇÃO B: Fallback — abre WhatsApp Web com a mensagem pré-preenchida
    // (útil durante desenvolvimento/testes)
    const waUrl = `https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(message)}`;
    console.log('📱 Link WhatsApp gerado (fallback):', waUrl);
    // Em produção com CallMeBot não precisa abrir o link
    // Em dev, pode abrir: window.open(waUrl, '_blank');

  } catch (err) {
    // Não bloquear o cadastro se a notificação falhar
    console.error('⚠️ Falha na notificação WhatsApp (não crítico):', err);
  }
}
