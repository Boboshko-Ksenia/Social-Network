from django.urls import path
from .views import (AuthTemplateView, RegisterView, LoginView, ConfirmEmailView, LogoutView, 
                    FriendsSectionView, FriendsActionView, FriendsSectionPaginationView, ProfileConfirmView)

urlpatterns = [
    path(route='auth/', view=AuthTemplateView.as_view(), name='auth'),
    path(route='register/', view=RegisterView.as_view(), name='register'),
    path(route='login/', view=LoginView.as_view(), name='login'),
    path('confirm-email/', ConfirmEmailView.as_view(), name='confirm_email'),
    path('logout/', LogoutView.as_view(), name='logout'),

    # Friends section
    path('friends/', FriendsSectionView.as_view(), name='friends'),
    
    # API endpoints for friends actions
    path('api/friends/action/<str:action>/', FriendsActionView.as_view(), name='friends_action'),
    path('api/friends/section/<str:section>/', FriendsSectionPaginationView.as_view(), name='friends_section'),

    # Profile confirmation
    path('profile/<int:user_id>/confirm/', ProfileConfirmView.as_view(), name='profile_confirm'),
]

