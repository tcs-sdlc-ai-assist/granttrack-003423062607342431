export interface Notification {
  id: string;
  user_id: string;
  event_type: string;
  message: string;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationSendRequest {
  user_id: string;
  event_type: string;
  message: string;
  related_entity_id?: string;
}
