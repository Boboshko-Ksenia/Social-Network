from django.shortcuts import render, redirect
from django.views.generic.base import TemplateView , View
from .forms import EmailUserCreationForm , EmailUserLoginForm ,ConfirmEmailForm
from django.contrib.auth import login
from django.http import JsonResponse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
import random
from django.core.mail import send_mail
from django.conf import settings
from django.contrib.auth import get_user_model
User = get_user_model()
# Create your views here.
@method_decorator(ensure_csrf_cookie, name='dispatch')
class AuthTemplateView(TemplateView):
    template_name = 'user_app/auth.html'

    def get(self, request, *args, **kwargs):
       if request.GET.get('reset') == '1':
              if 'email_send' in request.session:
                  del request.session['email_send']
                  
              
              if 'verification_code' in request.session:
                  del request.session['verification_code']
              if 'registered_user_id' in request.session:
                  del request.session['registered_user_id']
              if 'user_email' in request.session:
                  del request.session['user_email']
              return super().get(request, *args, **kwargs)
       return super().get(request, *args, **kwargs)

    def get_context_data(self, **kwargs) -> dict:
        context = super().get_context_data(**kwargs)
        context["form_register"] = EmailUserCreationForm()
        context['form_login'] = EmailUserLoginForm()
        context['form_confirm_email'] = ConfirmEmailForm()
        return context
    
    
class RegisterView(View):
    def post(self, request, *args, **kwargs):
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


            send_mail(
                subject='Підтвердження реєстрації у World IT',
                message=f'Ваш код підтвердження: {verification_code}',
                from_email=settings.EMAIL_HOST_USER,
                recipient_list=[user.email],
                fail_silently=False,
            )


        return redirect('auth')
        return JsonResponse({
            'success': False,
            'errors': form.errors.get_json_data()
        }, status= 400)
        


class LoginView(View):
    def post(self, request, *args, **kwargs):
        form = EmailUserLoginForm(request.POST)
        if form.is_valid():
            login(request, form.user)
            return redirect('home')
        return JsonResponse({
            'success': False,
            'errors': form.errors.get_json_data()
        }, status=400)

class ConfirmEmailView(View):
    def post(self, request):
        user_code = request.POST.get('code')
        saved_code = request.session.get('verification_code')
        user_id = request.session.get('registered_user_id')

        if user_code == saved_code:
            
            user = User.objects.get(id=user_id)
            user.is_active = True
            user.save()

            login(request, user)

            # Очищуємо сесію
            del request.session['verification_code']
            del request.session['registered_user_id']
            del request.session['user_email']
            del request.session['email_send']

            return redirect('home')
        else:

            return render(request, 'user_app/auth.html', {
                'show_confirm': True,
                'email': request.session.get('user_email'),
                'error': 'Невірний код. Спробуйте ще раз.'
            })