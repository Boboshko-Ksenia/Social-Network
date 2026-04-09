from django.urls import path
from .views import FriendsView

urlpatterns = [
    path(route= '', view= FriendsView.as_view(), name= 'friends'),
]


