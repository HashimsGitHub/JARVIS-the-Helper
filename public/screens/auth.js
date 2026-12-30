// Log in and create account.
import { api } from '../api.js';
import { h, showForm } from '../ui.js';

export const authScreen = (registering, notice) => ({
  title: 'JARVIS the Helper',
  render(context) {
    context.view.classList.add('auth-screen');
    const fields = [
      { name: 'username', label: 'Username', maxlength: registering ? 10 : 20 },
      { name: 'pin', label: '4-digit PIN', type: 'pin' },
    ];
    if (registering) fields.push({ name: 'pinConfirm', label: 'PIN again', type: 'pin' });

    showForm(context, {
      title: registering ? 'Create account' : 'Log in',
      intro: registering
        ? 'Create an account with a username (3 to 10 letters, numbers or _) and 4-digit PIN. A forgotten PIN cannot be recovered.'
        : notice,
      fields,
      footer: h('a', {
        class: 'switch',
        href: registering ? '#/' : '#/register',
        text: registering ? 'I already have an account' : 'Create a new account',
      }),
      submit: registering ? 'Create account' : 'Log in',
      onSubmit: async (values) => {
        const { user } = await api(registering ? 'account/register' : 'account/login', { method: 'POST', body: values });
        context.setUser(user);
      },
    });
    context.view.append(
      h(
        'section',
        { class: 'card auth-about' },
        h('h2', { text: 'About JARVIS' }),
        h('p', { class: 'empty', text: 'JARVIS keeps your groceries, appointments, tasks and medicines together, helping you stay organized and see what needs attention today.' }),
      ),
    );
  },
});
