from django.urls import path
from .views import  AuthTemplateView ,RegisterView, LoginView , ConfirmEmailView ,LogoutView



urlpatterns = [
    path(route= 'auth/', view= AuthTemplateView.as_view(), name= 'auth'),
    path(route= 'register/', view= RegisterView.as_view(), name= 'register'),
    path(route= 'login/', view= LoginView.as_view(), name= 'login'),
    path('confirm-email/', ConfirmEmailView.as_view(), name='confirm_email'),
    path('logout/', LogoutView.as_view(), name = 'logout'),
    
]

