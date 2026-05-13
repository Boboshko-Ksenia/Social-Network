from urllib import response
from django.shortcuts import render, redirect
from django.views.generic.base import TemplateView , View
from .forms import EmailUserCreationForm , EmailUserLoginForm ,ConfirmEmailForm
from django.contrib.auth import login , logout
from django.http import JsonResponse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
import random
from django.core.mail import send_mail
from django.conf import settings
from django.contrib.auth import get_user_model
User = get_user_model()
from django.http import HttpResponse
from django.contrib.auth.mixins import LoginRequiredMixin
# Create your views here.

class AuthTemplateView(TemplateView ):
    template_name = 'user_app/auth.html'
    
    def get(self, request, *args, **kwargs):
       response = super().get(request, *args, **kwargs)
       if request.GET.get('reset') == '1':
              if 'email_send' in request.session:
                  del request.session['email_send']
            
                  
              
              if 'verification_code' in request.session:
                  del request.session['verification_code']
              if 'registered_user_id' in request.session:
                  del request.session['registered_user_id']
              if 'user_email' in request.session:
                  del request.session['user_email']

              response.delete_cookie('email_send')
              return response
       return super().get(request, *args, **kwargs)

    def get_context_data(self, **kwargs) -> dict:
        context = super().get_context_data(**kwargs)
        context["form_register"] = EmailUserCreationForm()
        context['form_login'] = EmailUserLoginForm()
        context['form_confirm_email'] = ConfirmEmailForm()
        return context
    
    
class RegisterView(View):
    def post(self, request:HttpResponse, *args, **kwargs):
        form = EmailUserCreationForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.is_active = False 
            user.save()

            verification_code = str(random.randint(100000, 999999))
            request.session['verification_code'] = verification_code
            request.session['registered_user_id'] = user.id
            request.session['user_email'] = user.email
            request.session['email_send'] = True

            


            #send_mail(
            #    subject='Підтвердження реєстрації у World IT',
            #    message=f'Ваш код підтвердження: {verification_code}',
            #    from_email=settings.EMAIL_HOST_USER,
            #    recipient_list=[user.email],
            #    fail_silently=False,
            #)
            print(f'Код підтвердження для {user.email}: {verification_code}')

            response = JsonResponse({
                'success': True,
                'message': 'Користувача успішно зареєстровано'
            })

            # 2. Додаємо куку до цього ж JsonResponse
            response.set_cookie('email_send', 'true', max_age=600)
            




            return response
        return JsonResponse({
            'success': False,
            'errors': form.errors.get_json_data()
        }, status= 400)
        


class LoginView(View):
    def post(self, request:HttpResponse, *args, **kwargs):
        form = EmailUserLoginForm(request.POST)
        if form.is_valid():
            login(request, form.user)
            return JsonResponse({
                'success': True,
                'message': 'Користувача успішно зареєстровано'
            })
        return JsonResponse({
            'success': False,
            'errors': form.errors.get_json_data()
        }, status=400)

class ConfirmEmailView(View):
    def post(self, request):
        user_code = request.POST.get('code')
        saved_code = request.session.get('verification_code')
        user_id = request.session.get('registered_user_id')
        print('user_id:', user_id, 'user_code:', user_code, 'saved_code:', saved_code)
        if user_code == saved_code:

            user = User.objects.get(id=user_id)
            user.is_active = True
            user.save()

            login(request, user)

            
            del request.session['verification_code']
            del request.session['registered_user_id']
            del request.session['user_email']
            del request.session['email_send']

            response = JsonResponse({
                'success': True,
                'message': 'Пошту успішно підтверджено' 
            })

            
            response.delete_cookie('email_send')

            
            return response
        else:

            return render(request, 'user_app/auth.html', {
                'show_confirm': True,
                'email': request.session.get('user_email'),
                'error': 'Невірний код. Спробуйте ще раз.'
            })
        
class LogoutView(View):
    def post(self, request, *args, **kwargs):
        logout(request)
        return redirect('auth')
class FriendsView(TemplateView, LoginRequiredMixin):
    template_name = 'user_app/friends.html'
    # login_url = reverse_lazy('auth')
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context["sections"] = {
            "requests": {'title': 'Запити', 'users': get_user_by_section(self.request.user, 'requests')[:3]},
            'recommendations': {'title': 'Рекомендації', 'users': get_user_by_section(self.request.user, 'recommendations')[:6]},
            'friends': {'title': 'Всі друзі', 'users': get_user_by_section(self.request.user, 'friends')[:6]}
        }
        return context