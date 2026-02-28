/**
 * Serviço de notificações do navegador (Web Notifications API)
 * Funciona em tempo real mesmo com a aba em background
 */

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('Navegador não suporta Notifications API');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (err) {
      console.error('Erro ao solicitar permissão de notificação:', err);
      return false;
    }
  }

  return false;
}

export function sendNotification(
  title: string,
  options?: NotificationOptions
): void {
  if (!('Notification' in window)) {
    console.warn('Navegador não suporta Notifications API');
    return;
  }

  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'zelivery-notification',
        requireInteraction: false,
        ...options,
      });
    } catch (err) {
      console.error('Erro ao enviar notificação:', err);
    }
  }
}

export function sendNewRideNotification(
  origin: string,
  destination: string,
  value: string
): void {
  sendNotification('🚴 Zelivery - Nova Corrida!', {
    body: `De: ${origin}\nPara: ${destination}\nValor: ${value}`,
    tag: 'new-ride',
    requireInteraction: true,
  });
}

export function sendRideAcceptedNotification(clientName: string): void {
  sendNotification('✅ Corrida Aceita!', {
    body: `${clientName} aceitou sua corrida!`,
    tag: 'ride-accepted',
  });
}

export function sendDeliveryStatusNotification(status: string): void {
  const statusText = {
    accepted: 'Entregador aceitou sua corrida!',
    in_transit: 'Entregador está a caminho!',
    delivered: 'Corrida entregue! 🎉',
  }[status] || 'Atualização de status da corrida';

  sendNotification('📦 Atualização de Entrega', {
    body: statusText,
    tag: 'delivery-status',
  });
}
