from django.views.generic.base import TemplateView
from post_app.models import Post, PostLike
from django.core.paginator import Paginator
from django.http import JsonResponse 

from django.template.loader import render_to_string


from post_app.forms import PostForm
class HomeView(TemplateView):
    template_name = "home_app/home.html"
    model = Post
    
    context_object_name = 'posts'
    paginate_by = 5

    def get_context_data(self, **kwargs) -> dict:
        context = super().get_context_data(**kwargs)
        context['form_create_post'] = PostForm()
        context['posts'] = Post.objects.filter(author=self.request.user).order_by('-created_at')[:5]
        context['liked_ids'] = set(
            PostLike.objects.filter(user=self.request.user).values_list('post_id', flat=True)
        )
        return context
    def get_queryset(self):
        return Post.objects.filter(author=self.request.user).order_by('-created_at')

    def get(self, request, *args, **kwargs):
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest1':
            queryset = self.get_queryset()
            paginator = Paginator(queryset, self.paginate_by)
            page_number = request.GET.get('page')
            page_obj = paginator.get_page(page_number)
            if int(page_number) > paginator.num_pages:
                return JsonResponse({'success': False})
            liked_ids = set(
                PostLike.objects.filter(user=request.user).values_list('post_id', flat=True)
            )
            return JsonResponse({
                'success': True,
                'html': render_to_string(
                    'post_app/particles/show_post.html',
                    {'posts': page_obj.object_list, 'liked_ids': liked_ids},
                    request=request
                )
            })
        return super().get(request, *args, **kwargs)

