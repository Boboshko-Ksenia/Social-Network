from user_app.models import User, HiddenRecommendation

def get_user_by_section(user: User, section):
    if section == 'requests':
        return User.objects.filter(sent_friendships__to_user = user, sent_friendships__status = 'pending').order_by('id')

    if section == 'friends':
        sent_friend_ids = list(user.sent_friendships.filter(status= 'accepted').values_list('to_user_id', flat= True))
        received_friend_ids = list(user.received_friendships.filter(status= 'accepted').values_list('from_user_id', flat= True))
        
        return User.objects.filter(id__in= sent_friend_ids + received_friend_ids).order_by('id')
    
    if section == 'recommendations':
        # беремо id юзерів, який поточний користувач вже щось надсилав 
        sent_busy_ids = list(user.sent_friendships.values_list('to_user_id', flat= True))
        # Отримуємо id користувачів, які вже надсилали 
        received_busy_ids = list(user.received_friendships.values_list('from_user_id', flat= True))
        # Отримуємо id скритих користувачів
        hidden_ids = list(user.hidden_recommendations.values_list('hidden_user_id', flat=True))
        # Додаємо самого поточного користувача до виключень
        busy_ids = sent_busy_ids + received_busy_ids + hidden_ids + [user.id]
        # Рекомендації - це юзери без активного та прихованого зв'язків
        return User.objects.exclude(id__in = busy_ids).order_by('id')