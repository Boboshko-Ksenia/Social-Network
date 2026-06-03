import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from .models import Chat, Message


class ChatConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        self.chat_id = self.scope['url_route']['kwargs']['chat_id']
        self.room_group_name = f'chat_{self.chat_id}'

        user = self.scope.get('user')
        if user is None or user.is_anonymous:
            await self.close()
            return

        other_username = await self.get_other_username(user)
        if other_username is None:
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        history = await self.get_history()
        await self.send(text_data=json.dumps({
            'type': 'Connection is established',
            'username': other_username,
            'current_user': user.email,
            'history': history
        }))

        # Помечаем непрочитанные сообщения от другого пользователя как прочитанные
        read_ids = await self.mark_messages_read(user)
        if read_ids:
            await self.channel_layer.group_send(
                group=self.room_group_name,
                message={'type': 'read_receipt', 'message_ids': read_ids}
            )

    async def receive(self, text_data):
        data = json.loads(text_data)

        if data.get('type') == 'load_more':
            before_id = data.get('before_id')
            messages = await self.get_history(before_id=before_id)
            await self.send(text_data=json.dumps({
                'type': 'load_more',
                'messages': messages
            }))
            return

        text = data.get('message')
        if not text or not text.strip():
            return
        message = await self.save_message(text)
        await self.channel_layer.group_send(
            group=self.room_group_name,
            message={'type': 'send_message', 'message': message}
        )

    async def send_message(self, data):
        await self.send(text_data=json.dumps(data))
        # Если это не моё сообщение — сразу помечаем прочитанным
        msg = data.get('message', {})
        user = self.scope.get('user')
        if msg and msg.get('sender') != user.email:
            read_ids = await self.mark_single_read(msg['id'])
            if read_ids:
                await self.channel_layer.group_send(
                    group=self.room_group_name,
                    message={'type': 'read_receipt', 'message_ids': read_ids}
                )

    async def read_receipt(self, data):
        await self.send(text_data=json.dumps(data))

    @database_sync_to_async
    def save_message(self, text):
        user = self.scope.get('user')
        msg = Message.objects.create(text=text, chat_id=self.chat_id, sender=user)
        return {
            'id': msg.id,
            'sender': msg.sender.email,
            'text': msg.text,
            'datetime': msg.created_at.isoformat(),
            'is_read': msg.is_read
        }

    @database_sync_to_async
    def get_other_username(self, user):
        chat = Chat.objects.get(id=self.chat_id)
        other = chat.users.exclude(id=user.id).first()
        return other.email if other else None

    @database_sync_to_async
    def get_history(self, before_id=None, page_size=20):
        qs = Message.objects.filter(chat_id=self.chat_id).select_related('sender')
        if before_id:
            qs = qs.filter(id__lt=before_id)
        messages = list(qs.order_by('-id')[:page_size])
        messages.reverse()
        return [
            {'id': m.id, 'sender': m.sender.email, 'text': m.text, 'datetime': m.created_at.isoformat(), 'is_read': m.is_read}
            for m in messages
        ]

    @database_sync_to_async
    def mark_messages_read(self, user):
        qs = Message.objects.filter(chat_id=self.chat_id, is_read=False).exclude(sender=user)
        ids = list(qs.values_list('id', flat=True))
        qs.update(is_read=True)
        return ids

    @database_sync_to_async
    def mark_single_read(self, msg_id):
        qs = Message.objects.filter(id=msg_id, is_read=False)
        ids = list(qs.values_list('id', flat=True))
        qs.update(is_read=True)
        return ids
