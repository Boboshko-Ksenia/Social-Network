from django.db import models
from django.contrib.auth import get_user_model

user = get_user_model()

class Chat(models.Model):
    users = models.ManyToManyField(to=user, related_name="chats")
    admin = models.ForeignKey(to=user, blank=True, null=True, on_delete=models.CASCADE)
    name = models.CharField(max_length=30, blank=True, null=True)
    is_group = models.BooleanField(default=False)
    avatar = models.ImageField(upload_to="chat_app/chat_avatars/", blank=True, null=True)

    def __str__(self):
        return self.name or f"Chat: {self.id}"

class Message(models.Model):
    chat = models.ForeignKey(Chat, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(user, on_delete=models.CASCADE)
    text = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.sender.email}: {self.text[:30]}"