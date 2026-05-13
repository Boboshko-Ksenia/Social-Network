from django.shortcuts import render
from django.views.generic import ListView, FormView
from django.core.paginator import Paginator
from django.http import JsonResponse
from django.template.loader import render_to_string
from django.contrib.auth.mixins import LoginRequiredMixin
from django.urls import reverse_lazy
from django.views import View

from .models import Post, PostLike, Tag
from .forms import PostForm


class PostListView(ListView, LoginRequiredMixin):
    model = Post
    template_name = 'post_app/post_create.html'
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


class PostCreateView(LoginRequiredMixin, FormView):
    template_name = "post_app/post_create.html"
    form_class = PostForm
    success_url = reverse_lazy("post")
    login_url = reverse_lazy("auth")

    
    def get_form_kwargs(self):
        kwargs = super().get_form_kwargs()
        if self.request.method == "POST":
            kwargs["links"] = self.request.POST.getlist("links")
            kwargs["images"] = self.request.FILES.getlist("images")
        return kwargs

    def form_valid(self, form):
        post = form.save(author=self.request.user)
        if self.request.headers.get('X-Requested-With') == 'XMLHttpRequest':
            return JsonResponse({
                "success": True,
                "message": "Публікацію створено успішно",
                "redirect_url": str(self.success_url),
                "post_id": post.id,
            })
        from django.shortcuts import redirect
        return redirect(self.success_url)

    def form_invalid(self, form):
        return JsonResponse(
            {"success": False, "errors": form.errors.get_json_data()},
            status=400,
        )


class PostLikeView(LoginRequiredMixin, View):
    login_url = reverse_lazy("auth")

    def post(self, request, pk):
        post = Post.objects.get(pk=pk)
        like, created = PostLike.objects.get_or_create(user=request.user, post=post)
        
        if not created:
            like.delete()
            liked = False
        else:
            liked = True
        return JsonResponse({'liked': liked, 'count': post.likes.count()})


class TagCreateView(LoginRequiredMixin, View):
    login_url = reverse_lazy("auth")

    def post(self, request):
        name = request.POST.get('name', '').strip()
        if not name:
            return JsonResponse({'error': 'Назва тегу не може бути порожньою'}, status=400)
        tag, created = Tag.objects.get_or_create(name=name)
        return JsonResponse({'id': tag.id, 'name': tag.name, 'created': created})
