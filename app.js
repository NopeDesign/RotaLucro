const SUPABASE_URL = 'https://bbxirkzgvyzbhezyknbc.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_KkkjMZgB3D1hXh65vyAcJg_bR5LpNtN';
const LINK_ASSINATURA = 'https://wa.me/5511955304251?text=Ol%C3%A1!%20Quero%20assinar%20o%20CorreCerto%20para%20controlar%20meus%20ganhos%20e%20gastos.';

const linkAssinarEl = document.getElementById('link-assinar');
if (linkAssinarEl) {
  linkAssinarEl.href = LINK_ASSINATURA;
}

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function validarAssinatura(userId) {
  const { data: profile, error } = await supabaseClient
    .from('profiles')
    .select('status_assinatura, validade_ate')
    .eq('id', userId)
    .single();

  if (error || !profile) {
    return { liberado: false, motivo: 'Cadastro não encontrado. Fale com o suporte para liberar seu acesso.' };
  }

  if (profile.status_assinatura !== 'ativo') {
    return { liberado: false, motivo: 'Sua assinatura ainda não está ativa.' };
  }

  if (profile.validade_ate) {
    const hoje = new Date().toISOString().split('T')[0];
    if (profile.validade_ate < hoje) {
      return { liberado: false, motivo: 'Sua assinatura venceu. Renove para continuar usando o painel.' };
    }
  }

  return { liberado: true };
}

async function checkSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    const status = await validarAssinatura(session.user.id);
    if (status.liberado) {
      window.location.href = 'dashboard.html';
    } else {
      await supabaseClient.auth.signOut();
      showAlert(status.motivo, true, true);
    }
  }
}
checkSession();

function showAlert(message, isError = true, mostrarBotaoRenovar = false) {
  const box = document.getElementById('alert-box');
  box.innerHTML = `<p>${message}</p>`;

  if (mostrarBotaoRenovar) {
    box.innerHTML += `<a href="${LINK_ASSINATURA}" target="_blank" rel="noopener noreferrer" class="inline-block mt-2.5 px-3 py-1.5 bg-[#10B981] text-[#0A0D12] font-bold rounded-lg text-xs hover:bg-emerald-400 transition-colors">Falar no WhatsApp</a>`;
  }

  box.classList.remove(
    'hidden',
    'bg-red-500/10', 'border-red-500/30', 'text-red-300',
    'bg-emerald-500/10', 'border-emerald-500/30', 'text-emerald-300'
  );

  if (isError) {
    box.classList.add('bg-red-500/10', 'border-red-500/30', 'text-red-300');
  } else {
    box.classList.add('bg-emerald-500/10', 'border-emerald-500/30', 'text-emerald-300');
  }
}

function hideAlert() {
  document.getElementById('alert-box').classList.add('hidden');
}

document.getElementById('form-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert();
  const btn = document.getElementById('btn-login');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  btn.disabled = true;
  btn.innerHTML = '<span>Verificando assinatura...</span>';

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showAlert('E-mail ou senha inválidos.');
    btn.disabled = false;
    btn.innerHTML = '<span>Acessar minha conta</span>';
    return;
  }

  const status = await validarAssinatura(data.user.id);
  if (!status.liberado) {
    await supabaseClient.auth.signOut();
    showAlert(status.motivo, true, true);
    btn.disabled = false;
    btn.innerHTML = '<span>Acessar minha conta</span>';
    return;
  }

  window.location.href = 'dashboard.html';
});

async function resetPassword() {
  const email = document.getElementById('login-email').value.trim();
  if (!email) {
    showAlert('Preencha seu e-mail primeiro para enviar o link de recuperação.');
    return;
  }
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email);
  if (error) {
    showAlert(error.message);
  } else {
    showAlert('Enviamos o link de recuperação para o seu e-mail.', false);
  }
}