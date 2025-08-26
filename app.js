// Estado da aplicação
let state = {
  policiais: [],
  senhasSorteadas: [],
  agendamentos: {},
  currentMonth: new Date().getMonth(),
  currentYear: new Date().getFullYear(),
  selectedDate: null, // Para armazenar a data selecionada no modal
  editingSenhaPolicial: null, // Para armazenar o policial sendo editado
};

// Inicialização da aplicação
document.addEventListener("DOMContentLoaded", function () {
  initApp();
});

function initApp() {
  // Carregar dados salvos
  loadData();

  // Configurar event listeners
  setupEventListeners();

  // Renderizar interface inicial
  renderPoliciaisTable();
  renderCalendar();

  // Atualizar mês atual no calendário
  updateCurrentMonthDisplay();
}

function setupEventListeners() {
  // Navegação entre abas
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.addEventListener("click", function () {
      const tabId = this.getAttribute("data-tab");
      switchTab(tabId);
    });
  });

  // Busca de policiais
  document
    .getElementById("search-police")
    .addEventListener("input", function () {
      filterPoliciaisTable(this.value);
    });

  // Importação de Excel
  document
    .getElementById("excel-import")
    .addEventListener("change", function () {
      importFromExcel(this.files[0]);
    });

  // Fechar modais clicando fora
  window.addEventListener("click", function (event) {
    if (event.target.classList.contains("modal")) {
      event.target.style.display = "none";
    }
  });
}

function switchTab(tabId) {
  // Remover classe active de todas as abas
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.classList.remove("active");
  });
  document.querySelectorAll(".tab-content").forEach((content) => {
    content.classList.remove("active");
  });

  // Ativar aba selecionada
  document.querySelector(`[data-tab="${tabId}"]`).classList.add("active");
  document.getElementById(tabId).classList.add("active");

  // Ações específicas por aba
  if (tabId === "calendario") {
    renderCalendar();
  }
}

// Função utilitária para formatar datas sem problemas de timezone
function formatDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Função utilitária para criar data local sem problemas de timezone
function createLocalDate(year, month, day) {
  return new Date(year, month, day);
}

// Função utilitária para parsear data string para Date local
function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Gerenciamento de Policiais
function showAddPoliceModal() {
  document.getElementById("add-police-modal").style.display = "block";
}

function closeModal(modalId) {
  document.getElementById(modalId).style.display = "none";
  // Limpar formulários
  const form = document.querySelector(`#${modalId} form`);
  if (form) {
    form.reset();
  }
  // Limpar data selecionada
  state.selectedDate = null;
  // Limpar policial sendo editado
  state.editingSenhaPolicial = null;
}

function addPolicial() {
  const matricula = document.getElementById("matricula").value.trim();
  const nome = document.getElementById("nome").value.trim();
  const posto = document.getElementById("posto").value;
  const telefone = document.getElementById("telefone").value.trim();
  const email = document.getElementById("email").value.trim();

  if (!matricula || !nome || !posto) {
    alert(
      "Por favor, preencha os campos obrigatórios (Matrícula, Nome, Posto/Graduação)."
    );
    return;
  }

  // Verificar se matrícula já existe
  if (state.policiais.some((p) => p.matricula === matricula)) {
    alert("Já existe um policial com esta matrícula.");
    return;
  }

  const policial = {
    id: Date.now(),
    matricula,
    nome,
    posto,
    telefone,
    email,
    senhaAC4: null,
  };

  state.policiais.push(policial);
  saveData();
  renderPoliciaisTable();
  closeModal("add-police-modal");

  alert("Policial adicionado com sucesso!");
}

function editPolicial(id) {
  const policial = state.policiais.find((p) => p.id === id);
  if (!policial) return;

  // Preencher formulário com dados existentes
  document.getElementById("matricula").value = policial.matricula;
  document.getElementById("nome").value = policial.nome;
  document.getElementById("posto").value = policial.posto;
  document.getElementById("telefone").value = policial.telefone || "";
  document.getElementById("email").value = policial.email || "";

  // Mudar função do botão para editar
  const saveButton = document.querySelector("#add-police-modal .btn-primary");
  saveButton.textContent = "Atualizar";
  saveButton.onclick = () => updatePolicial(id);

  showAddPoliceModal();
}

function updatePolicial(id) {
  const matricula = document.getElementById("matricula").value.trim();
  const nome = document.getElementById("nome").value.trim();
  const posto = document.getElementById("posto").value;
  const telefone = document.getElementById("telefone").value.trim();
  const email = document.getElementById("email").value.trim();

  if (!matricula || !nome || !posto) {
    alert("Por favor, preencha os campos obrigatórios.");
    return;
  }

  // Verificar se matrícula já existe (exceto o próprio)
  if (state.policiais.some((p) => p.matricula === matricula && p.id !== id)) {
    alert("Já existe outro policial com esta matrícula.");
    return;
  }

  const policial = state.policiais.find((p) => p.id === id);
  if (policial) {
    policial.matricula = matricula;
    policial.nome = nome;
    policial.posto = posto;
    policial.telefone = telefone;
    policial.email = email;

    saveData();
    renderPoliciaisTable();
    closeModal("add-police-modal");

    // Restaurar botão original
    const saveButton = document.querySelector("#add-police-modal .btn-primary");
    saveButton.textContent = "Salvar";
    saveButton.onclick = addPolicial;

    alert("Policial atualizado com sucesso!");
  }
}

function deletePolicial(id) {
  if (confirm("Tem certeza que deseja excluir este policial?")) {
    state.policiais = state.policiais.filter((p) => p.id !== id);
    saveData();
    renderPoliciaisTable();
    alert("Policial excluído com sucesso!");
  }
}

// Nova função para editar senha manualmente
function editarSenhaManual(id) {
  const policial = state.policiais.find((p) => p.id === id);
  if (!policial) return;

  state.editingSenhaPolicial = policial;

  // Preencher informações do policial no modal
  document.getElementById("senha-policial-nome").textContent = policial.nome;
  document.getElementById("senha-policial-matricula").textContent =
    policial.matricula;
  document.getElementById("senha-policial-posto").textContent = policial.posto;

  // Preencher senha atual se existir
  document.getElementById("senha-ac4-input").value = policial.senhaAC4 || "";

  // Mostrar modal
  document.getElementById("edit-senha-modal").style.display = "block";
}

function salvarSenhaManual() {
  if (!state.editingSenhaPolicial) {
    alert("Erro: Nenhum policial selecionado.");
    return;
  }

  const senhaInput = document.getElementById("senha-ac4-input").value.trim();

  if (!senhaInput) {
    alert("Por favor, digite uma senha.");
    return;
  }

  const senha = parseInt(senhaInput);

  if (isNaN(senha) || senha < 1 || senha > 999) {
    alert("A senha deve ser um número entre 1 e 999.");
    return;
  }

  // Verificar se a senha já está sendo usada por outro policial
  const policialComSenha = state.policiais.find(
    (p) => p.senhaAC4 === senha && p.id !== state.editingSenhaPolicial.id
  );
  if (policialComSenha) {
    const confirmar = confirm(
      `A senha ${senha} já está sendo usada pelo policial ${policialComSenha.nome} (${policialComSenha.matricula}).\n\nDeseja continuar mesmo assim? Isso criará senhas duplicadas.`
    );
    if (!confirmar) {
      return;
    }
  }

  // Atribuir a senha
  state.editingSenhaPolicial.senhaAC4 = senha;

  saveData();
  renderPoliciaisTable();
  closeModal("edit-senha-modal");

  alert(
    `Senha ${senha} definida com sucesso para ${state.editingSenhaPolicial.nome}!`
  );
}

function renderPoliciaisTable() {
  const tbody = document.querySelector("#policiais-table tbody");
  tbody.innerHTML = "";

  state.policiais.forEach((policial) => {
    const row = document.createElement("tr");
    row.innerHTML = `
            <td>${policial.matricula}</td>
            <td>${policial.nome}</td>
            <td>${policial.posto}</td>
            <td>${policial.telefone || "-"}</td>
            <td>${policial.email || "-"}</td>
            <td>
                ${
                  policial.senhaAC4
                    ? `<span class="senha-display">${policial.senhaAC4}</span>`
                    : '<span class="no-senha">Não sorteada</span>'
                }
            </td>
            <td class="actions-cell">
                <button class="btn btn-secondary btn-small" onclick="editPolicial(${
                  policial.id
                })">
                    <i class="fas fa-edit"></i> Editar
                </button>
                <button class="btn btn-info btn-small" onclick="editarSenhaManual(${
                  policial.id
                })">
                    <i class="fas fa-hashtag"></i> Senha
                </button>
                <button class="btn btn-danger btn-small" onclick="deletePolicial(${
                  policial.id
                })">
                    <i class="fas fa-trash"></i> Excluir
                </button>
            </td>
        `;
    tbody.appendChild(row);
  });
}

function filterPoliciaisTable(searchTerm) {
  const rows = document.querySelectorAll("#policiais-table tbody tr");
  rows.forEach((row) => {
    const text = row.textContent.toLowerCase();
    const showRow = text.includes(searchTerm.toLowerCase());
    row.style.display = showRow ? "" : "none";
  });
}

// Função para limpar todos os policiais
function limparTodosPoliciais() {
  const totalPoliciais = state.policiais.length;

  if (totalPoliciais === 0) {
    alert("Não há policiais cadastrados para excluir.");
    return;
  }

  // Listar alguns policiais para mostrar o que será excluído
  let policiaisList = state.policiais
    .slice(0, 10) // Mostrar apenas os primeiros 10 para não sobrecarregar o alert
    .map((p) => `• ${p.matricula} - ${p.nome} (${p.posto})`)
    .join("\n");

  if (state.policiais.length > 10) {
    policiaisList += `\n... e mais ${state.policiais.length - 10} policial(is)`;
  }

  const confirmMessage = `🚨 ATENÇÃO MÁXIMA! 🚨\n\nVocê está prestes a EXCLUIR TODOS os ${totalPoliciais} policiais cadastrados!\n\nPoliciais que serão perdidos:\n${policiaisList}\n\n⚠️ ESTA AÇÃO TAMBÉM IRÁ:\n❌ Limpar TODOS os sorteios de senhas\n❌ Excluir TODOS os agendamentos do calendário\n❌ APAGAR PERMANENTEMENTE todos os dados!\n\n💀 ESTA AÇÃO É IRREVERSÍVEL!\n💀 TODOS OS DADOS SERÃO PERDIDOS PARA SEMPRE!\n\nTem ABSOLUTA CERTEZA que deseja continuar?`;

  if (confirm(confirmMessage)) {
    // Segunda confirmação para ação crítica
    const segundaConfirmacao = confirm(
      `🔴 ÚLTIMA CONFIRMAÇÃO! 🔴\n\nEsta é sua última chance!\n\nVocê confirma que deseja EXCLUIR PERMANENTEMENTE:\n\n📊 ${totalPoliciais} policiais\n🎲 Todos os sorteios de senhas\n📅 Todos os agendamentos\n💾 Todos os dados salvos\n\n⚠️ DIGITE "CONFIRMAR EXCLUSÃO" se tiver certeza ou CANCELE para abortar.`
    );

    if (segundaConfirmacao) {
      // Terceira confirmação final
      const confirmacaoFinal = prompt(
        `🚨 CONFIRMAÇÃO FINAL 🚨\n\nPara prosseguir com a exclusão TOTAL de todos os dados, digite exatamente:\n\nEXCLUIR TUDO\n\n(Digite "EXCLUIR TUDO" ou deixe em branco para cancelar)`
      );

      if (confirmacaoFinal === "EXCLUIR TUDO") {
        // Limpar todos os dados
        state.policiais = [];
        state.senhasSorteadas = [];
        state.agendamentos = {};

        // Salvar estado limpo
        saveData();

        // Atualizar interface
        renderPoliciaisTable();
        renderCalendar();
        renderSorteioResult();

        alert(
          `✅ EXCLUSÃO CONCLUÍDA!\n\nTodos os dados foram excluídos permanentemente:\n• ${totalPoliciais} policiais removidos\n• Senhas sorteadas limpas\n• Agendamentos excluídos\n• Sistema resetado com sucesso`
        );
      } else {
        alert("❌ Operação cancelada. Nenhum dado foi excluído.");
      }
    } else {
      alert("❌ Operação cancelada. Nenhum dado foi excluído.");
    }
  } else {
    alert("❌ Operação cancelada. Nenhum dado foi excluído.");
  }
}

// Sorteio de Senhas
function realizarSorteio() {
  const qtySenhas = parseInt(document.getElementById("qty-senhas").value);

  if (qtySenhas <= 0 || qtySenhas > state.policiais.length) {
    alert(`Quantidade inválida. Deve ser entre 1 e ${state.policiais.length}.`);
    return;
  }

  // Embaralhar policiais
  const policiaisDisponiveis = [...state.policiais];
  const sorteados = [];

  for (let i = 0; i < qtySenhas; i++) {
    const randomIndex = Math.floor(Math.random() * policiaisDisponiveis.length);
    const policial = policiaisDisponiveis.splice(randomIndex, 1)[0];

    sorteados.push({
      policial,
      senha: i + 1,
    });
  }

  state.senhasSorteadas = sorteados;
  renderSorteioResult();
}

function renderSorteioResult() {
  const resultDiv = document.getElementById("sorteio-result");

  if (state.senhasSorteadas.length === 0) {
    resultDiv.innerHTML = "<p>Nenhum sorteio realizado ainda.</p>";
    return;
  }

  let html = "<h3>Resultado do Sorteio</h3>";
  html += '<div class="sorteio-items">';

  state.senhasSorteadas.forEach((item) => {
    html += `
            <div class="sorteio-item">
                <div class="police-info">
                    <div class="police-name">${item.policial.nome}</div>
                    <div class="police-details">${item.policial.posto} - Mat: ${item.policial.matricula}</div>
                </div>
                <div class="senha-number">#${item.senha}</div>
            </div>
        `;
  });

  html += "</div>";
  resultDiv.innerHTML = html;
}

function confirmarSorteio() {
  if (state.senhasSorteadas.length === 0) {
    alert("Realize um sorteio primeiro.");
    return;
  }

  if (confirm("Confirmar e atribuir as senhas sorteadas aos policiais?")) {
    // Limpar senhas existentes
    state.policiais.forEach((p) => (p.senhaAC4 = null));

    // Atribuir novas senhas
    state.senhasSorteadas.forEach((item) => {
      const policial = state.policiais.find((p) => p.id === item.policial.id);
      if (policial) {
        policial.senhaAC4 = item.senha;
      }
    });

    saveData();
    renderPoliciaisTable();
    renderSorteioResult();

    alert("Senhas atribuídas com sucesso!");
  }
}

// Calendário com correção de datas
function changeMonth(direction) {
  state.currentMonth += direction;
  if (state.currentMonth > 11) {
    state.currentMonth = 0;
    state.currentYear++;
  } else if (state.currentMonth < 0) {
    state.currentMonth = 11;
    state.currentYear--;
  }

  renderCalendar();
  updateCurrentMonthDisplay();
}

function updateCurrentMonthDisplay() {
  const monthNames = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ];

  document.getElementById("current-month").textContent = `${
    monthNames[state.currentMonth]
  } ${state.currentYear}`;
}

function renderCalendar() {
  const calendar = document.getElementById("calendar-grid");
  calendar.innerHTML = "";

  // Cabeçalhos dos dias da semana
  const dayHeaders = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  dayHeaders.forEach((day) => {
    const header = document.createElement("div");
    header.className = "calendar-header";
    header.textContent = day;
    calendar.appendChild(header);
  });

  // Criar datas usando construtor local para evitar problemas de timezone
  const firstDay = createLocalDate(state.currentYear, state.currentMonth, 1);
  const lastDay = createLocalDate(state.currentYear, state.currentMonth + 1, 0);

  // Calcular o primeiro dia da grid (incluindo dias do mês anterior)
  const startDate = createLocalDate(state.currentYear, state.currentMonth, 1);
  const daysToSubtract = firstDay.getDay();
  startDate.setDate(1 - daysToSubtract);

  // Gerar 42 dias (6 semanas x 7 dias)
  for (let i = 0; i < 42; i++) {
    const currentDate = createLocalDate(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );

    const dayElement = document.createElement("div");
    dayElement.className = "calendar-day";

    // Verificar se é do mês atual
    const isCurrentMonth =
      currentDate.getMonth() === state.currentMonth &&
      currentDate.getFullYear() === state.currentYear;

    if (!isCurrentMonth) {
      dayElement.classList.add("other-month");
    }

    // Formatar data como string para usar como chave
    const dateString = formatDateString(currentDate);
    const agendamentos = state.agendamentos[dateString] || [];

    if (agendamentos.length > 0) {
      dayElement.classList.add("scheduled");
    } else if (isCurrentMonth) {
      dayElement.classList.add("available");
    }

    dayElement.innerHTML = `
            <div class="day-number">${currentDate.getDate()}</div>
            <div class="day-events">
                ${agendamentos
                  .map(
                    (ag) => `
                    <div class="event">${ag.policial.nome.split(" ")[0]}</div>
                `
                  )
                  .join("")}
            </div>
        `;

    dayElement.addEventListener("click", () => {
      if (isCurrentMonth) {
        showScheduleModal(dateString);
      }
    });

    calendar.appendChild(dayElement);
  }
}

function showScheduleModal(date) {
  state.selectedDate = date;
  document.getElementById("schedule-date").value = date;

  // Popular select com policiais que têm senha
  const policeSelect = document.getElementById("schedule-police");
  policeSelect.innerHTML = '<option value="">Selecione um policial...</option>';

  const policiaisComSenha = state.policiais.filter((p) => p.senhaAC4);
  policiaisComSenha.forEach((policial) => {
    const option = document.createElement("option");
    option.value = policial.id;
    option.textContent = `${policial.nome} (Senha #${policial.senhaAC4})`;
    policeSelect.appendChild(option);
  });

  document.getElementById("schedule-modal").style.display = "block";
}

function scheduleAC4() {
  const date = document.getElementById("schedule-date").value;
  const policeId = parseInt(document.getElementById("schedule-police").value);
  const time = document.getElementById("schedule-time").value;
  const location = document.getElementById("schedule-location").value;
  const notes = document.getElementById("schedule-notes").value;

  if (!policeId || !time) {
    alert("Por favor, selecione um policial e informe o horário.");
    return;
  }

  const policial = state.policiais.find((p) => p.id === policeId);
  if (!policial) return;

  if (!state.agendamentos[date]) {
    state.agendamentos[date] = [];
  }

  const agendamento = {
    id: Date.now(),
    policial,
    time,
    location,
    notes,
  };

  state.agendamentos[date].push(agendamento);
  saveData();
  renderCalendar();
  closeModal("schedule-modal");

  alert("AC4 agendado com sucesso!");
}

// Funções de limpeza do calendário
function limparDia() {
  if (!state.selectedDate) {
    alert("Nenhuma data selecionada.");
    return;
  }

  const dateObj = parseLocalDate(state.selectedDate);
  const dateFormatted = dateObj.toLocaleDateString("pt-BR");
  const agendamentos = state.agendamentos[state.selectedDate] || [];

  if (agendamentos.length === 0) {
    alert("Não há agendamentos para este dia.");
    return;
  }

  const confirmMessage = `⚠️ ATENÇÃO! ⚠️\n\nVocê está prestes a EXCLUIR todos os agendamentos do dia ${dateFormatted}.\n\nAgendamentos que serão perdidos:\n${agendamentos
    .map((ag) => `• ${ag.policial.nome} às ${ag.time}`)
    .join(
      "\n"
    )}\n\n❌ ESTA AÇÃO NÃO PODE SER DESFEITA!\n\nTem certeza que deseja continuar?`;

  if (confirm(confirmMessage)) {
    delete state.agendamentos[state.selectedDate];
    saveData();
    renderCalendar();
    closeModal("schedule-modal");
    alert(`✅ Todos os agendamentos do dia ${dateFormatted} foram excluídos.`);
  }
}

function limparMes() {
  const monthNames = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ];

  const monthName = monthNames[state.currentMonth];
  const year = state.currentYear;

  // Contar agendamentos do mês atual
  let totalAgendamentos = 0;
  const agendamentosDoMes = [];

  Object.entries(state.agendamentos).forEach(([date, agendamentos]) => {
    const dateObj = parseLocalDate(date);
    if (
      dateObj.getMonth() === state.currentMonth &&
      dateObj.getFullYear() === state.currentYear
    ) {
      totalAgendamentos += agendamentos.length;
      agendamentos.forEach((ag) => {
        agendamentosDoMes.push({
          date: dateObj.toLocaleDateString("pt-BR"),
          policial: ag.policial.nome,
          time: ag.time,
        });
      });
    }
  });

  if (totalAgendamentos === 0) {
    alert(`Não há agendamentos para ${monthName} de ${year}.`);
    return;
  }

  let agendamentosList = agendamentosDoMes
    .slice(0, 10) // Mostrar apenas os primeiros 10 para não sobrecarregar o alert
    .map((ag) => `• ${ag.date} - ${ag.policial} às ${ag.time}`)
    .join("\n");

  if (agendamentosDoMes.length > 10) {
    agendamentosList += `\n... e mais ${
      agendamentosDoMes.length - 10
    } agendamento(s)`;
  }

  const confirmMessage = `🚨 ATENÇÃO MÁXIMA! 🚨\n\nVocê está prestes a EXCLUIR TODOS os agendamentos de ${monthName} ${year}.\n\nTotal de agendamentos: ${totalAgendamentos}\n\nPrimeiros agendamentos que serão perdidos:\n${agendamentosList}\n\n❌ ESTA AÇÃO É IRREVERSÍVEL!\n❌ TODOS OS DADOS SERÃO PERDIDOS PERMANENTEMENTE!\n\nTem ABSOLUTA CERTEZA que deseja continuar?`;

  if (confirm(confirmMessage)) {
    // Segunda confirmação para ação crítica
    const segundaConfirmacao = confirm(
      `🔴 ÚLTIMA CONFIRMAÇÃO! 🔴\n\nEsta é sua última chance!\n\nVocê confirma que deseja EXCLUIR PERMANENTEMENTE todos os ${totalAgendamentos} agendamentos de ${monthName} ${year}?\n\nDigite OK para confirmar ou Cancelar para abortar.`
    );

    if (segundaConfirmacao) {
      // Remover todos os agendamentos do mês atual
      Object.keys(state.agendamentos).forEach((date) => {
        const dateObj = parseLocalDate(date);
        if (
          dateObj.getMonth() === state.currentMonth &&
          dateObj.getFullYear() === state.currentYear
        ) {
          delete state.agendamentos[date];
        }
      });

      saveData();
      renderCalendar();
      alert(
        `✅ Todos os ${totalAgendamentos} agendamentos de ${monthName} ${year} foram excluídos permanentemente.`
      );
    }
  }
}

// Importação/Exportação com correção de datas
function importFromExcel(file) {
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const workbook = XLSX.read(e.target.result, { type: "binary" });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      let importados = 0;
      let erros = 0;

      data.forEach((row) => {
        try {
          const matricula = row["Matricula"] || row["matricula"];
          const nome = row["Nome"] || row["nome"];
          const posto =
            row["Posto"] ||
            row["posto"] ||
            row["Graduação"] ||
            row["graduacao"];
          const telefone = row["Telefone"] || row["telefone"] || "";
          const email = row["Email"] || row["email"] || "";

          if (!matricula || !nome || !posto) {
            erros++;
            return;
          }

          // Verificar se matrícula já existe
          if (state.policiais.some((p) => p.matricula === matricula)) {
            erros++;
            return;
          }

          const policial = {
            id: Date.now() + importados,
            matricula: String(matricula),
            nome: String(nome),
            posto: String(posto),
            telefone: String(telefone),
            email: String(email),
            senhaAC4: null,
          };

          state.policiais.push(policial);
          importados++;
        } catch (error) {
          erros++;
        }
      });

      saveData();
      renderPoliciaisTable();

      alert(
        `Importação concluída!\nImportados: ${importados}\nErros: ${erros}`
      );
    } catch (error) {
      alert("Erro ao importar arquivo. Verifique o formato.");
    }
  };

  reader.readAsBinaryString(file);
}

// Função corrigida para exportar PDF com melhor ajuste
function exportToPDF(type) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF("landscape"); // ← MUDANÇA: Modo paisagem

  // Configurações gerais
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15; // ← MUDANÇA: Margem menor

  // Cabeçalho principal
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18); // ← MUDANÇA: Fonte menor
  doc.text("AC4 Manager", margin, 25);

  if (type === "policiais") {
    // Título da seção
    doc.setFontSize(14); // ← MUDANÇA: Fonte menor
    doc.text("Lista de Policiais", margin, 40);

    // Data de geração
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      `Data de Geração: ${new Date().toLocaleDateString("pt-BR")}`,
      margin,
      50
    );

    // Configurações da tabela - LARGURAS CORRIGIDAS
    const tableStartY = 65;
    const colWidths = [20, 60, 35, 35, 55, 20]; // ← MUDANÇA: Larguras ajustadas
    const rowHeight = 7; // ← MUDANÇA: Altura menor
    let currentY = tableStartY;

    // Cabeçalho da tabela
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9); // ← MUDANÇA: Fonte menor
    doc.setFillColor(242, 242, 242);
    doc.rect(
      margin,
      currentY,
      colWidths.reduce((a, b) => a + b, 0),
      rowHeight,
      "F"
    );

    // Bordas do cabeçalho
    doc.setDrawColor(0, 0, 0);
    doc.rect(
      margin,
      currentY,
      colWidths.reduce((a, b) => a + b, 0),
      rowHeight
    );

    // Texto do cabeçalho
    let currentX = margin + 2;
    const headers = ["Mat.", "Nome", "Posto", "Telefone", "Email", "Senha"];
    headers.forEach((header, index) => {
      doc.text(header, currentX, currentY + 5);
      if (index < headers.length - 1) {
        doc.line(
          currentX + colWidths[index] - 2,
          currentY,
          currentX + colWidths[index] - 2,
          currentY + rowHeight
        );
      }
      currentX += colWidths[index];
    });

    currentY += rowHeight;

    // Dados da tabela
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8); // ← MUDANÇA: Fonte ainda menor para dados

    state.policiais.forEach((policial, index) => {
      // Verificar se precisa de nova página
      if (currentY + rowHeight > pageHeight - margin) {
        doc.addPage();
        currentY = margin;

        // Repetir cabeçalho na nova página
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setFillColor(242, 242, 242);
        doc.rect(
          margin,
          currentY,
          colWidths.reduce((a, b) => a + b, 0),
          rowHeight,
          "F"
        );
        doc.rect(
          margin,
          currentY,
          colWidths.reduce((a, b) => a + b, 0),
          rowHeight
        );

        currentX = margin + 2;
        headers.forEach((header, idx) => {
          doc.text(header, currentX, currentY + 5);
          if (idx < headers.length - 1) {
            doc.line(
              currentX + colWidths[idx] - 2,
              currentY,
              currentX + colWidths[idx] - 2,
              currentY + rowHeight
            );
          }
          currentX += colWidths[idx];
        });

        currentY += rowHeight;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
      }

      // Cor alternada das linhas
      if (index % 2 === 0) {
        doc.setFillColor(248, 248, 248);
        doc.rect(
          margin,
          currentY,
          colWidths.reduce((a, b) => a + b, 0),
          rowHeight,
          "F"
        );
      }

      // Bordas da linha
      doc.rect(
        margin,
        currentY,
        colWidths.reduce((a, b) => a + b, 0),
        rowHeight
      );

      // Dados da linha - TEXTOS TRUNCADOS
      currentX = margin + 2;
      const rowData = [
        policial.matricula,
        policial.nome.length > 25
          ? policial.nome.substring(0, 22) + "..."
          : policial.nome, // ← MUDANÇA
        policial.posto.length > 12
          ? policial.posto.substring(0, 9) + "..."
          : policial.posto, // ← MUDANÇA
        policial.telefone || "-",
        policial.email && policial.email.length > 20
          ? policial.email.substring(0, 17) + "..."
          : policial.email || "-", // ← MUDANÇA
        policial.senhaAC4 ? "#" + policial.senhaAC4 : "N/A", // ← MUDANÇA
      ];

      rowData.forEach((data, idx) => {
        doc.text(String(data), currentX, currentY + 5);
        if (idx < rowData.length - 1) {
          doc.line(
            currentX + colWidths[idx] - 2,
            currentY,
            currentX + colWidths[idx] - 2,
            currentY + rowHeight
          );
        }
        currentX += colWidths[idx];
      });

      currentY += rowHeight;
    });
  } else if (type === "calendario") {
    // ... (código do calendário permanece igual)
    const monthNames = [
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro",
    ];

    // Título da seção
    doc.setFontSize(14);
    doc.text(
      `Calendário AC4 - ${monthNames[state.currentMonth]} ${state.currentYear}`,
      margin,
      40
    );

    // Data de geração
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      `Data de Geração: ${new Date().toLocaleDateString("pt-BR")}`,
      margin,
      50
    );

    let currentY = 65;

    // Agrupar agendamentos por data
    const agendamentosPorData = {};
    Object.entries(state.agendamentos).forEach(([date, agendamentos]) => {
      const dateObj = parseLocalDate(date);
      if (
        dateObj.getMonth() === state.currentMonth &&
        dateObj.getFullYear() === state.currentYear
      ) {
        agendamentosPorData[date] = agendamentos;
      }
    });

    // Ordenar datas
    const datasOrdenadas = Object.keys(agendamentosPorData).sort();

    if (datasOrdenadas.length === 0) {
      doc.setFont("helvetica", "italic");
      doc.text(
        "Nenhum agendamento encontrado para este mês.",
        margin,
        currentY
      );
    } else {
      datasOrdenadas.forEach((date) => {
        const agendamentos = agendamentosPorData[date];
        const dateFormatted = parseLocalDate(date).toLocaleDateString("pt-BR");

        // Verificar se precisa de nova página
        if (currentY + 30 > pageHeight - margin) {
          doc.addPage();
          currentY = margin;
        }

        // Data
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text(dateFormatted, margin, currentY);
        currentY += 12;

        // Tabela de agendamentos
        const tableColWidths = [80, 30, 35, 80]; // Nome, Matrícula, Horário, Local
        const tableRowHeight = 7;

        // Cabeçalho da tabela
        doc.setFontSize(9);
        doc.setFillColor(242, 242, 242);
        doc.rect(
          margin,
          currentY,
          tableColWidths.reduce((a, b) => a + b, 0),
          tableRowHeight,
          "F"
        );
        doc.rect(
          margin,
          currentY,
          tableColWidths.reduce((a, b) => a + b, 0),
          tableRowHeight
        );

        let tableX = margin + 2;
        const tableHeaders = ["Policial", "Matrícula", "Horário", "Local"];
        tableHeaders.forEach((header, idx) => {
          doc.text(header, tableX, currentY + 5);
          if (idx < tableHeaders.length - 1) {
            doc.line(
              tableX + tableColWidths[idx] - 2,
              currentY,
              tableX + tableColWidths[idx] - 2,
              currentY + tableRowHeight
            );
          }
          tableX += tableColWidths[idx];
        });

        currentY += tableRowHeight;

        // Dados dos agendamentos
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        agendamentos.forEach((ag, index) => {
          // Verificar se precisa de nova página
          if (currentY + tableRowHeight > pageHeight - margin) {
            doc.addPage();
            currentY = margin;
          }

          // Cor alternada
          if (index % 2 === 0) {
            doc.setFillColor(248, 248, 248);
            doc.rect(
              margin,
              currentY,
              tableColWidths.reduce((a, b) => a + b, 0),
              tableRowHeight,
              "F"
            );
          }

          // Bordas
          doc.rect(
            margin,
            currentY,
            tableColWidths.reduce((a, b) => a + b, 0),
            tableRowHeight
          );

          // Dados
          tableX = margin + 2;
          const agendamentoData = [
            ag.policial.nome.length > 30
              ? ag.policial.nome.substring(0, 27) + "..."
              : ag.policial.nome,
            ag.policial.matricula,
            ag.time,
            (ag.location || "").length > 30
              ? (ag.location || "").substring(0, 27) + "..."
              : ag.location || "-",
          ];

          agendamentoData.forEach((data, idx) => {
            doc.text(String(data), tableX, currentY + 5);
            if (idx < agendamentoData.length - 1) {
              doc.line(
                tableX + tableColWidths[idx] - 2,
                currentY,
                tableX + tableColWidths[idx] - 2,
                currentY + tableRowHeight
              );
            }
            tableX += tableColWidths[idx];
          });

          currentY += tableRowHeight;
        });

        currentY += 12; // Espaço entre datas
      });
    }
  }

  doc.save(`ac4-manager-${type}-${new Date().toISOString().split("T")[0]}.pdf`);
}

function exportToExcel(type) {
  let data = [];
  let filename = "";

  if (type === "policiais") {
    data = state.policiais.map((p) => ({
      Matrícula: p.matricula,
      Nome: p.nome,
      "Posto/Graduação": p.posto,
      Telefone: p.telefone || "",
      Email: p.email || "",
      "Senha AC4": p.senhaAC4 || "",
    }));
    filename = "policiais";
  } else if (type === "calendario") {
    data = [];
    Object.entries(state.agendamentos).forEach(([date, agendamentos]) => {
      agendamentos.forEach((ag) => {
        data.push({
          Data: parseLocalDate(date).toLocaleDateString("pt-BR"),
          Policial: ag.policial.nome,
          Matrícula: ag.policial.matricula,
          Horário: ag.time,
          Local: ag.location || "",
          Observações: ag.notes || "",
        });
      });
    });
    filename = "calendario";
  }

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Dados");
  XLSX.writeFile(
    wb,
    `ac4-manager-${filename}-${new Date().toISOString().split("T")[0]}.xlsx`
  );
}

// Função corrigida para exportar Word
function exportToWord(type) {
  let content = "";

  if (type === "policiais") {
    content = `<h1>AC4 Manager - Lista de Policiais</h1>`;
    content += `<p><strong>Data de Geração:</strong> ${new Date().toLocaleDateString(
      "pt-BR"
    )}</p>`;
    content += `<table border="1" style="border-collapse: collapse; width: 100%; font-size: 12px;">`;
    content += `<tr style="background-color: #f2f2f2;">
            <th style="padding: 8px; width: 10%;">Matrícula</th>
            <th style="padding: 8px; width: 25%;">Nome</th>
            <th style="padding: 8px; width: 15%;">Posto</th>
            <th style="padding: 8px; width: 15%;">Telefone</th>
            <th style="padding: 8px; width: 25%;">Email</th>
            <th style="padding: 8px; width: 10%;">Senha AC4</th>
        </tr>`;

    state.policiais.forEach((p, index) => {
      const bgColor = index % 2 === 0 ? "#f8f8f8" : "white";
      content += `<tr style="background-color: ${bgColor};">
                <td style="padding: 6px; border: 1px solid #ddd;">${
                  p.matricula
                }</td>
                <td style="padding: 6px; border: 1px solid #ddd; word-wrap: break-word;">${
                  p.nome
                }</td>
                <td style="padding: 6px; border: 1px solid #ddd;">${
                  p.posto
                }</td>
                <td style="padding: 6px; border: 1px solid #ddd;">${
                  p.telefone || "-"
                }</td>
                <td style="padding: 6px; border: 1px solid #ddd; word-wrap: break-word;">${
                  p.email || "-"
                }</td>
                <td style="padding: 6px; border: 1px solid #ddd; text-align: center;">${
                  p.senhaAC4 ? "#" + p.senhaAC4 : "Não sorteada"
                }</td>
            </tr>`;
    });
    content += `</table>`;
  } else if (type === "calendario") {
    // ... (código do calendário para Word)
    const monthNames = [
      "Janeiro",
      "Fevereiro",
      "Março",
      "Abril",
      "Maio",
      "Junho",
      "Julho",
      "Agosto",
      "Setembro",
      "Outubro",
      "Novembro",
      "Dezembro",
    ];
    content = `<h1>AC4 Manager - Calendário</h1>`;
    content += `<p><strong>Período:</strong> ${
      monthNames[state.currentMonth]
    } ${state.currentYear}</p>`;
    content += `<p><strong>Data de Geração:</strong> ${new Date().toLocaleDateString(
      "pt-BR"
    )}</p>`;

    Object.entries(state.agendamentos).forEach(([date, agendamentos]) => {
      const dateObj = parseLocalDate(date);
      if (
        dateObj.getMonth() === state.currentMonth &&
        dateObj.getFullYear() === state.currentYear
      ) {
        content += `<h3>${dateObj.toLocaleDateString("pt-BR")}</h3>`;
        content += `<ul>`;
        agendamentos.forEach((ag) => {
          content += `<li><strong>${ag.policial.nome}</strong> - ${ag.time}`;
          if (ag.location) content += ` (${ag.location})`;
          if (ag.notes) content += ` - ${ag.notes}`;
          content += `</li>`;
        });
        content += `</ul>`;
      }
    });
  }

  const blob = new Blob(
    [
      `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>AC4 Manager</title>
            <style>
                body { 
                    font-family: Arial, sans-serif; 
                    margin: 20px;
                    font-size: 12px;
                }
                table { 
                    border-collapse: collapse; 
                    width: 100%; 
                    margin: 20px 0;
                    page-break-inside: avoid;
                }
                th, td { 
                    border: 1px solid #ddd; 
                    padding: 6px; 
                    text-align: left;
                    word-wrap: break-word;
                    overflow-wrap: break-word;
                }
                th { 
                    background-color: #f2f2f2; 
                    font-weight: bold;
                }
                @media print {
                    body { margin: 10px; }
                    table { page-break-inside: avoid; }
                }
            </style>
        </head>
        <body>
            ${content}
        </body>
        </html>
    `,
    ],
    { type: "application/msword" }
  );

  saveAs(
    blob,
    `ac4-manager-${type}-${new Date().toISOString().split("T")[0]}.doc`
  );
}

// Persistência de dados
function saveData() {
  localStorage.setItem("ac4-manager-data", JSON.stringify(state));
}

function loadData() {
  const savedData = localStorage.getItem("ac4-manager-data");
  if (savedData) {
    try {
      const parsed = JSON.parse(savedData);
      state.policiais = parsed.policiais || [];
      state.senhasSorteadas = parsed.senhasSorteadas || [];
      state.agendamentos = parsed.agendamentos || {};
      state.currentMonth = parsed.currentMonth || new Date().getMonth();
      state.currentYear = parsed.currentYear || new Date().getFullYear();
    } catch (error) {
      console.error("Erro ao carregar dados salvos:", error);
    }
  }
}
