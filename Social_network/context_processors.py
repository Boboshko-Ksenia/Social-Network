from post_app.forms import PostForm


def post_form(request):
    if request.user.is_authenticated:
        return {'form_create_post': PostForm()}
    return {}
