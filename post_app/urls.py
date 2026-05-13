from django.urls import path
from .views import PostListView, PostCreateView, PostLikeView, TagCreateView

urlpatterns = [
    path(route='', view=PostListView.as_view(), name='post'),
    path('create/', PostCreateView.as_view(), name='post_create'),
    path('tags/create/', TagCreateView.as_view(), name='tag_create'),
    path('<int:pk>/like/', PostLikeView.as_view(), name='post_like'),
]
