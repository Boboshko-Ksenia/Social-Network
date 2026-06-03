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
from django.template.loader import render_to_string
from .utils.friend_queries import get_user_by_section
from .models import Friendship, HiddenRecommendation
from django.core.paginator import Paginator
from django.views.decorators.http import require_http_methods
from django.utils.decorators import method_decorator
# Create your views here.
from django.views.generic import TemplateView
from post_app.models import Post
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
class FriendsSectionView(FriendsView):
    template_name = 'user_app/friends.html'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        return context


# API ендпоїнти для дей з друзями через AJAX

class FriendsActionView(LoginRequiredMixin, View):
    """Базовий view для всіх дей з друзями"""
    
    def get_user_or_404(self, user_id):
        try:
            return User.objects.get(id=user_id)
        except User.DoesNotExist:
            return None
    
    def post(self, request, *args, **kwargs):
        action = kwargs.get('action')
        user_id = request.POST.get('user_id')
        
        if not user_id:
            return JsonResponse({'success': False, 'message': 'user_id не задан'}, status=400)
        
        target_user = self.get_user_or_404(user_id)
        if not target_user:
            return JsonResponse({'success': False, 'message': 'Користувач не знайден'}, status=404)
        
        if target_user.id == request.user.id:
            return JsonResponse({'success': False, 'message': 'Не можете виконувати дію над собою'}, status=400)
        
        if action == 'send':
            return self.send_request(request.user, target_user)
        elif action == 'accept':
            return self.accept_request(request.user, target_user)
        elif action == 'decline':
            return self.decline_request(request.user, target_user)
        elif action == 'remove':
            return self.remove_friend(request.user, target_user)
        elif action == 'hide':
            return self.hide_recommendation(request.user, target_user)
        else:
            return JsonResponse({'success': False, 'message': 'Невідома дія'}, status=400)
    
    def send_request(self, from_user, to_user):
        """Надіслати запит дружби"""
        try:
            # Перевіряємо, чи вже існує запит
            existing = Friendship.objects.filter(from_user=from_user, to_user=to_user).first()
            if existing:
                return JsonResponse({'success': False, 'message': 'Запит уже надіслан'}, status=400)
            
            Friendship.objects.create(from_user=from_user, to_user=to_user, status='pending')
            return JsonResponse({'success': True, 'message': 'Запит надіслан'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': str(e)}, status=400)
    
    def accept_request(self, from_user, to_user):
        """Прийняти запит дружби"""
        try:
            # Пошук запиту від to_user до from_user
            friendship = Friendship.objects.filter(from_user=to_user, to_user=from_user, status='pending').first()
            if not friendship:
                return JsonResponse({'success': False, 'message': 'Запит не знайден'}, status=404)
            
            friendship.status = 'accepted'
            friendship.save()
            return JsonResponse({'success': True, 'message': 'Запит прийнятий'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': str(e)}, status=400)
    
    def decline_request(self, from_user, to_user):
        """Відхилити запит дружби"""
        try:
            friendship = Friendship.objects.filter(from_user=to_user, to_user=from_user, status='pending').first()
            if not friendship:
                return JsonResponse({'success': False, 'message': 'Запит не знайден'}, status=404)
            
            friendship.delete()
            return JsonResponse({'success': True, 'message': 'Запит відхилений'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': str(e)}, status=400)
    
    def remove_friend(self, from_user, to_user):
        """Видалити друга"""
        try:
            # Видаляємо обидва варіанти дружби
            Friendship.objects.filter(from_user=from_user, to_user=to_user, status='accepted').delete()
            Friendship.objects.filter(from_user=to_user, to_user=from_user, status='accepted').delete()
            return JsonResponse({'success': True, 'message': 'Друг видален'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': str(e)}, status=400)
    
    def hide_recommendation(self, from_user, to_user):
        """Сховати користувача з рекомендацій"""
        try:
            HiddenRecommendation.objects.get_or_create(user=from_user, hidden_user=to_user)
            return JsonResponse({'success': True, 'message': 'Користувач схований'})
        except Exception as e:
            return JsonResponse({'success': False, 'message': str(e)}, status=400)


class FriendsSectionPaginationView(LoginRequiredMixin, View):
    
    
    def get(self, request, *args, **kwargs):
        section = kwargs.get('section')
        page = request.GET.get('page', 1)
        per_page = request.GET.get('per_page', 6)
        
        if section not in ['requests', 'recommendations', 'friends']:
            return JsonResponse({'success': False, 'message': 'Невідома секція'}, status=400)
        
        try:
            per_page = int(per_page)
        except ValueError:
            per_page = 6
        
        # Отримуємо користувачів за секцією
        users = get_user_by_section(request.user, section)
        
        # Пагінація
        paginator = Paginator(users, per_page)
        try:
            page_obj = paginator.page(page)
        except Exception:
            return JsonResponse({'success': False, 'message': 'Сторінка не знайдена'}, status=404)
        
        # Рендеримо частину з користувачами
        users_html = render_to_string('user_app/partials/friends_cards.html', {
            'users': page_obj.object_list,
            'section': section
        })
        
        return JsonResponse({
            'success': True,
            'html': users_html,
            'has_next': page_obj.has_next(),
            'has_prev': page_obj.has_previous(),
            'current_page': page_obj.number,
            'total_pages': paginator.num_pages
        })
        


class ProfileConfirmView(LoginRequiredMixin, TemplateView):
    template_name = 'user_app/profile_confirm.html'

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        user_id = self.kwargs['user_id']
        profile_user = User.objects.get(id=user_id)
        context['profile_user'] = profile_user
        context['posts'] = Post.objects.filter(author_id=user_id).order_by('-created_at')
        # Проверяем, есть ли входящий запрос
        context['has_request'] = Friendship.objects.filter(from_user=profile_user, to_user=self.request.user, status='pending').exists()
        # Количество друзей
        friends_count = Friendship.objects.filter(from_user=profile_user, status='accepted').count() + Friendship.objects.filter(to_user=profile_user, status='accepted').count()
        context['friends_count'] = friends_count
        return context

    def post(self, request, *args, **kwargs):
        user_id = self.kwargs['user_id']
        profile_user = User.objects.get(id=user_id)
        # Подтверждение дружбы
        friendship = Friendship.objects.filter(from_user=profile_user, to_user=request.user, status='pending').first()
        if friendship:
            friendship.status = 'accepted'
            friendship.save()
            return redirect('friends')
        return redirect('friends')