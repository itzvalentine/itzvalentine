// ===== DATA & STORAGE =====

const CATEGORIES = {
  income: ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other Income'],
  expense: ['Housing', 'Food & Groceries', 'Transport', 'Utilities', 'Healthcare', 'Entertainment', 'Shopping', 'Education', 'Savings', 'Other']
};

const CATEGORY_ICONS = {
  'Salary': '💼', 'Freelance': '💻', 'Business': '🏢', 'Investment': '📈',
  'Gift': '🎁', 'Other Income': '💵',
  'Housing': '🏠', 'Food & Groceries': '🛒', 'Transport': '🚗',
  'Utilities': '💡', 'Healthcare': '🏥', 'Entertainment': '🎬',
  'Shopping': '🛍️', 'Education': '📚', 'Savings': '🏦', 'Other': '📦'
};

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

let transactions = load('ft_transactions', []);
let budgets      = load('ft_budgets', []);

function saveTx() { save('ft_transactions', transactions); }
function saveBudgets() { save('ft_budgets', budgets); }

// ===== NAVIGATION =====

const navLinks  = document.querySelectorAll('.nav-link');
const tabPanels = document.querySelectorAll('.tab-panel');
const pageTitle = document.getElementById('pageTitle');
const sidebar   = document.getElementById('sidebar');
const menuBtn   = document.getElementById('menuBtn');
const sidebarClose = document.getElementById('sidebarClose');

function switchTab(tab) {
  navLinks.forEach(l => l.classList.toggle('active', l.dataset.tab === tab));
  tabPanels.forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
  const titles = { dashboard: 'Dashboard', transactions: 'Transactions', budgets: 'Budgets', adviser: 'Adviser' };
  pageTitle.textContent = titles[tab] || tab;
  if (tab === 'dashboard')    renderDashboard();
  if (tab === 'transactions') renderTransactions();
  if (tab === 'budgets')      renderBudgets();
  if (tab === 'adviser')      renderAdviser();
  sidebar.classList.remove('open');
}

navLinks.forEach(l => l.addEventListener('click', e => { e.preventDefault(); switchTab(l.dataset.tab); }));
menuBtn.addEventListener('click', () => sidebar.classList.add('open'));
sidebarClose.addEventListener('click', () => sidebar.classList.remove('open'));

document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });

// ===== HELPERS =====

function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}

function getMonthKey(dateStr) { return dateStr.slice(0, 7); }

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function progressColor(pct) {
  if (pct >= 100) return '#ef4444';
  if (pct >= 80)  return '#eab308';
  return '#22c55e';
}

// ===== DASHBOARD =====

let barChartInst, pieChartInst;

function renderDashboard() {
  const totalIncome   = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const net           = totalIncome - totalExpenses;
  const savingsRate   = totalIncome > 0 ? ((net / totalIncome) * 100).toFixed(1) : 0;

  document.getElementById('totalIncome').textContent   = fmt(totalIncome);
  document.getElementById('totalExpenses').textContent = fmt(totalExpenses);
  document.getElementById('netBalance').textContent    = fmt(net);
  document.getElementById('savingsRate').textContent   = `${savingsRate}%`;

  renderBarChart();
  renderPieChart();
  renderRecentTransactions();
}

function getMonthlyData() {
  const months = {};
  transactions.forEach(t => {
    const m = getMonthKey(t.date);
    if (!months[m]) months[m] = { income: 0, expense: 0 };
    months[m][t.type] += t.amount;
  });
  const keys = Object.keys(months).sort().slice(-6);
  return { keys, months };
}

function renderBarChart() {
  const { keys, months } = getMonthlyData();
  const labels   = keys.map(k => { const [y, m] = k.split('-'); return new Date(y, m-1).toLocaleString('default', { month: 'short', year: '2-digit' }); });
  const incomes  = keys.map(k => months[k].income);
  const expenses = keys.map(k => months[k].expense);

  if (barChartInst) barChartInst.destroy();
  barChartInst = new Chart(document.getElementById('barChart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Income',   data: incomes,  backgroundColor: 'rgba(34,197,94,0.7)', borderRadius: 6 },
        { label: 'Expenses', data: expenses, backgroundColor: 'rgba(239,68,68,0.7)', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#8b90a7' } } },
      scales: {
        x: { ticks: { color: '#8b90a7' }, grid: { color: '#2e3248' } },
        y: { ticks: { color: '#8b90a7', callback: v => '$' + v }, grid: { color: '#2e3248' } }
      }
    }
  });
}

function renderPieChart() {
  const catTotals = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    catTotals[t.category] = (catTotals[t.category] || 0) + t.amount;
  });

  const labels = Object.keys(catTotals);
  const data   = Object.values(catTotals);
  const colors = ['#3b82f6','#a855f7','#ec4899','#f97316','#eab308','#22c55e','#14b8a6','#06b6d4','#8b5cf6','#ef4444'];

  if (pieChartInst) pieChartInst.destroy();
  pieChartInst = new Chart(document.getElementById('pieChart'), {
    type: 'doughnut',
    data: {
      labels: labels.length ? labels : ['No expenses'],
      datasets: [{ data: data.length ? data : [1], backgroundColor: colors, borderWidth: 0 }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#8b90a7', padding: 14, font: { size: 11 } } }
      }
    }
  });
}

function renderRecentTransactions() {
  const container = document.getElementById('recentTransactions');
  const recent    = [...transactions].sort((a,b) => b.date.localeCompare(a.date)).slice(0, 5);

  if (!recent.length) {
    container.innerHTML = '<p class="empty-state">No transactions yet.</p>';
    return;
  }

  container.innerHTML = recent.map(t => `
    <div class="tx-item">
      <div class="tx-left">
        <div class="tx-icon ${t.type}">${CATEGORY_ICONS[t.category] || '💰'}</div>
        <div>
          <div class="tx-desc">${escHtml(t.description)}</div>
          <div class="tx-meta">${t.category} · ${formatDate(t.date)}</div>
        </div>
      </div>
      <div class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}</div>
    </div>
  `).join('');
}

// ===== TRANSACTIONS =====

function populateCategorySelect(selectEl, type) {
  const cats = type ? CATEGORIES[type] : [...CATEGORIES.income, ...CATEGORIES.expense];
  selectEl.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join('');
}

function renderTransactions() {
  const type  = document.getElementById('filterType').value;
  const cat   = document.getElementById('filterCategory').value;
  const month = document.getElementById('filterMonth').value;

  let filtered = [...transactions];
  if (type !== 'all')  filtered = filtered.filter(t => t.type === type);
  if (cat  !== 'all')  filtered = filtered.filter(t => t.category === cat);
  if (month)           filtered = filtered.filter(t => t.date.startsWith(month));
  filtered.sort((a,b) => b.date.localeCompare(a.date));

  const tbody      = document.getElementById('transactionTableBody');
  const emptyState = document.getElementById('txEmptyState');

  if (!filtered.length) {
    tbody.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';
  tbody.innerHTML = filtered.map(t => `
    <tr>
      <td>${formatDate(t.date)}</td>
      <td>${escHtml(t.description)}</td>
      <td><span class="badge badge-category">${escHtml(t.category)}</span></td>
      <td><span class="badge badge-${t.type}">${t.type}</span></td>
      <td style="color:${t.type === 'income' ? '#22c55e' : '#ef4444'}; font-weight:600">
        ${t.type === 'income' ? '+' : '-'}${fmt(t.amount)}
      </td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-ghost btn-sm" onclick="editTransaction('${t.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteTransaction('${t.id}')">Del</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function setupFilterCategoryOptions() {
  const sel  = document.getElementById('filterCategory');
  const all  = [...new Set(transactions.map(t => t.category))].sort();
  sel.innerHTML = '<option value="all">All Categories</option>' + all.map(c => `<option value="${c}">${c}</option>`).join('');
}

['filterType','filterCategory','filterMonth'].forEach(id => {
  document.getElementById(id).addEventListener('change', renderTransactions);
});

// ===== ADD / EDIT TRANSACTION MODAL =====

const addModal        = document.getElementById('addModal');
const transactionForm = document.getElementById('transactionForm');
const txTypeSelect    = document.getElementById('txType');
const txCategorySelect= document.getElementById('txCategory');
const modalTitle      = document.getElementById('modalTitle');

function openModal() {
  addModal.classList.add('open');
  document.getElementById('editId').value = '';
  transactionForm.reset();
  modalTitle.textContent = 'Add Transaction';
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('txDate').value = today;
  populateCategorySelect(txCategorySelect, txTypeSelect.value);
}

function closeModal() { addModal.classList.remove('open'); }

txTypeSelect.addEventListener('change', () => populateCategorySelect(txCategorySelect, txTypeSelect.value));

document.getElementById('openAddModal').addEventListener('click', openModal);
document.getElementById('closeAddModal').addEventListener('click', closeModal);
document.getElementById('cancelAdd').addEventListener('click', closeModal);
addModal.addEventListener('click', e => { if (e.target === addModal) closeModal(); });

transactionForm.addEventListener('submit', e => {
  e.preventDefault();
  const editId = document.getElementById('editId').value;
  const tx = {
    id:          editId || crypto.randomUUID(),
    type:        txTypeSelect.value,
    date:        document.getElementById('txDate').value,
    description: document.getElementById('txDesc').value.trim(),
    category:    txCategorySelect.value,
    amount:      parseFloat(document.getElementById('txAmount').value)
  };

  if (editId) {
    const idx = transactions.findIndex(t => t.id === editId);
    if (idx !== -1) transactions[idx] = tx;
  } else {
    transactions.push(tx);
  }

  saveTx();
  closeModal();
  renderTransactions();
  setupFilterCategoryOptions();
  renderDashboard();
});

function editTransaction(id) {
  const t = transactions.find(t => t.id === id);
  if (!t) return;
  openModal();
  modalTitle.textContent = 'Edit Transaction';
  document.getElementById('editId').value = t.id;
  txTypeSelect.value = t.type;
  populateCategorySelect(txCategorySelect, t.type);
  document.getElementById('txDate').value = t.date;
  document.getElementById('txDesc').value = t.description;
  txCategorySelect.value = t.category;
  document.getElementById('txAmount').value = t.amount;
}

function exportCSV() {
  if (!transactions.length) { alert('No transactions to export yet.'); return; }
  const rows = [['Date','Description','Category','Type','Amount']];
  [...transactions].sort((a,b) => b.date.localeCompare(a.date)).forEach(t => {
    rows.push([t.date, `"${t.description.replace(/"/g,'""')}"`, t.category, t.type, t.type === 'income' ? t.amount : -t.amount]);
  });
  const csv  = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `fintrack-${currentMonthKey()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('exportCsv').addEventListener('click', exportCSV);

function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  transactions = transactions.filter(t => t.id !== id);
  saveTx();
  renderTransactions();
  setupFilterCategoryOptions();
  renderDashboard();
}

// ===== BUDGETS =====

const budgetModal    = document.getElementById('budgetModal');
const budgetForm     = document.getElementById('budgetForm');
const budgetCatSel   = document.getElementById('budgetCategory');

function openBudgetModal() {
  budgetModal.classList.add('open');
  budgetForm.reset();
  populateCategorySelect(budgetCatSel, 'expense');
  document.getElementById('budgetMonth').value = currentMonthKey();
}

function closeBudgetModal() { budgetModal.classList.remove('open'); }

document.getElementById('openBudgetModal').addEventListener('click', openBudgetModal);
document.getElementById('closeBudgetModal').addEventListener('click', closeBudgetModal);
document.getElementById('cancelBudget').addEventListener('click', closeBudgetModal);
budgetModal.addEventListener('click', e => { if (e.target === budgetModal) closeBudgetModal(); });

budgetForm.addEventListener('submit', e => {
  e.preventDefault();
  const category = budgetCatSel.value;
  const month    = document.getElementById('budgetMonth').value;
  const limit    = parseFloat(document.getElementById('budgetLimit').value);

  const existing = budgets.findIndex(b => b.category === category && b.month === month);
  if (existing !== -1) {
    budgets[existing].limit = limit;
  } else {
    budgets.push({ id: crypto.randomUUID(), category, month, limit });
  }
  saveBudgets();
  closeBudgetModal();
  renderBudgets();
});

function renderBudgets() {
  const grid       = document.getElementById('budgetGrid');
  const emptyState = document.getElementById('budgetEmptyState');

  if (!budgets.length) {
    grid.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';
  const sorted = [...budgets].sort((a,b) => b.month.localeCompare(a.month) || a.category.localeCompare(b.category));

  grid.innerHTML = sorted.map(b => {
    const spent = transactions
      .filter(t => t.type === 'expense' && t.category === b.category && t.date.startsWith(b.month))
      .reduce((s, t) => s + t.amount, 0);
    const pct  = Math.min((spent / b.limit) * 100, 100);
    const color = progressColor(pct);
    const [yr, mo] = b.month.split('-');
    const label    = new Date(yr, mo - 1).toLocaleString('default', { month: 'long', year: 'numeric' });

    return `
      <div class="budget-card">
        <div class="budget-card-header">
          <div>
            <div class="budget-cat">${CATEGORY_ICONS[b.category] || '📦'} ${escHtml(b.category)}</div>
            <div class="budget-month">${label}</div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="deleteBudget('${b.id}')">✕</button>
        </div>
        <div class="budget-progress-wrap">
          <div class="budget-progress-bar" style="width:${pct}%;background:${color}"></div>
        </div>
        <div class="budget-amounts">
          <span>Spent: <strong style="color:${color}">${fmt(spent)}</strong></span>
          <span class="budget-pct" style="color:${color}">${pct.toFixed(0)}%</span>
          <span>Limit: <strong>${fmt(b.limit)}</strong></span>
        </div>
      </div>
    `;
  }).join('');
}

function deleteBudget(id) {
  if (!confirm('Delete this budget?')) return;
  budgets = budgets.filter(b => b.id !== id);
  saveBudgets();
  renderBudgets();
}

// ===== ADVISER =====

function renderAdviser() {
  const cards    = document.getElementById('adviceCards');
  const insights = generateInsights();
  cards.innerHTML = insights.map(i => `
    <div class="advice-card ${i.level}">
      <div class="advice-icon">${i.icon}</div>
      <div class="advice-title">${i.title}</div>
      <div class="advice-body">${i.body}</div>
    </div>
  `).join('') || '<p class="empty-state">Add transactions to get personalised advice.</p>';
}

function generateInsights() {
  const insights = [];
  const mn = currentMonthKey();

  const monthIncome  = transactions.filter(t => t.type === 'income'  && t.date.startsWith(mn)).reduce((s,t) => s+t.amount, 0);
  const monthExpense = transactions.filter(t => t.type === 'expense' && t.date.startsWith(mn)).reduce((s,t) => s+t.amount, 0);
  const totalIncome  = transactions.filter(t => t.type === 'income').reduce((s,t) => s+t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s,t) => s+t.amount, 0);
  const net          = totalIncome - totalExpense;

  // Savings rate
  if (totalIncome > 0) {
    const rate = ((net / totalIncome) * 100).toFixed(1);
    if (rate >= 20) {
      insights.push({ level:'success', icon:'🏆', title:'Excellent Savings Rate', body:`You're saving ${rate}% of your income. Financial experts recommend 20%. Keep it up!` });
    } else if (rate >= 10) {
      insights.push({ level:'warning', icon:'💡', title:'Good But Could Be Better', body:`Your savings rate is ${rate}%. Try to reach 20% by cutting discretionary spending.` });
    } else if (totalIncome > 0) {
      insights.push({ level:'danger', icon:'⚠️', title:'Low Savings Rate', body:`You're saving only ${rate}% of your income. Review your expenses and look for areas to cut back.` });
    }
  }

  // Overspending vs income this month
  if (monthIncome > 0 && monthExpense > monthIncome) {
    insights.push({ level:'danger', icon:'🔴', title:'Overspending This Month', body:`This month's expenses (${fmt(monthExpense)}) exceed income (${fmt(monthIncome)}). You need to reduce spending by ${fmt(monthExpense - monthIncome)}.` });
  } else if (monthIncome > 0 && monthExpense / monthIncome > 0.7) {
    insights.push({ level:'warning', icon:'📉', title:'High Spending This Month', body:`${((monthExpense/monthIncome)*100).toFixed(0)}% of this month's income is spent. Try to keep expenses under 70% of income.` });
  }

  // Budget alerts
  budgets.filter(b => b.month === mn).forEach(b => {
    const spent = transactions
      .filter(t => t.type === 'expense' && t.category === b.category && t.date.startsWith(mn))
      .reduce((s,t) => s+t.amount, 0);
    const pct = (spent / b.limit) * 100;
    if (pct >= 100) {
      insights.push({ level:'danger', icon:'🚨', title:`${b.category} Budget Exceeded`, body:`You've spent ${fmt(spent)} of your ${fmt(b.limit)} budget (${pct.toFixed(0)}%). Stop further spending in this category.` });
    } else if (pct >= 80) {
      insights.push({ level:'warning', icon:'⏰', title:`${b.category} Budget Alert`, body:`You've used ${pct.toFixed(0)}% of your ${b.category} budget. Only ${fmt(b.limit - spent)} remaining.` });
    }
  });

  // Top spending category
  const catTotals = {};
  transactions.filter(t => t.type === 'expense').forEach(t => { catTotals[t.category] = (catTotals[t.category] || 0) + t.amount; });
  const topCat = Object.entries(catTotals).sort((a,b) => b[1]-a[1])[0];
  if (topCat && totalExpense > 0) {
    const pct = ((topCat[1] / totalExpense) * 100).toFixed(0);
    insights.push({ level: pct > 40 ? 'warning' : 'info', icon:'📊', title:'Top Spending Category', body:`Your biggest expense is ${topCat[0]} at ${fmt(topCat[1])} (${pct}% of all expenses). ${pct > 40 ? 'Consider reducing this.' : 'This looks balanced.'}` });
  }

  // Emergency fund
  if (totalExpense > 0 && net > 0) {
    const months3 = monthExpense * 3;
    if (net < months3) {
      insights.push({ level:'warning', icon:'🛡️', title:'Build Your Emergency Fund', body:`Aim to save ${fmt(months3)} (3 months of expenses). Your current net is ${fmt(net)}. You need ${fmt(months3 - net)} more.` });
    } else {
      insights.push({ level:'success', icon:'✅', title:'Emergency Fund Goal Met', body:`Your savings cover over 3 months of expenses. Consider investing the surplus for long-term growth.` });
    }
  }

  // General tips if not enough data
  if (!transactions.length) {
    insights.push({ level:'info', icon:'📝', title:'Get Started', body:'Add your income and expense transactions to receive personalised financial advice.' });
  }

  return insights;
}

// ===== CHAT =====

const CHAT_RESPONSES = [
  { keywords:['save','saving','savings'], response: "To improve savings: (1) Pay yourself first — transfer 10-20% of income to savings immediately. (2) Use the 50/30/20 rule: 50% needs, 30% wants, 20% savings. (3) Set up automatic transfers on payday." },
  { keywords:['budget','budgeting'], response: "A solid budget starts with tracking all income and categorising expenses. Use the 50/30/20 rule as a starting point, then adjust based on your goals. Set monthly limits for each category and review weekly." },
  { keywords:['debt','loan','credit card'], response: "For debt: prioritise high-interest debt first (avalanche method). Pay minimum on all debts, then throw extra money at the highest-rate debt. Once paid off, roll that payment into the next." },
  { keywords:['invest','investing','stocks','shares'], response: "For beginners: (1) Max out your emergency fund (3-6 months expenses). (2) Contribute to tax-advantaged accounts (401k, IRA, ISA etc.). (3) Consider low-cost index funds for long-term growth. Never invest money you can't afford to lose." },
  { keywords:['emergency','emergency fund'], response: "Your emergency fund should cover 3-6 months of essential expenses. Keep it in a high-yield savings account. Once you hit 3 months, focus on investing while topping it up to 6 months over time." },
  { keywords:['income','earn','salary','raise'], response: "To grow income: (1) Negotiate your salary annually. (2) Build a side income with freelancing or a skill-based business. (3) Invest in skills that command higher pay. Multiple income streams reduce financial risk." },
  { keywords:['groceries','food','eating'], response: "Food budgeting tips: plan meals weekly, make a shopping list and stick to it, buy in bulk for non-perishables, use cashback apps, and cook at home instead of eating out. These alone can save hundreds per month." },
  { keywords:['house','rent','mortgage','housing'], response: "Housing should ideally be under 30% of gross income. If renting, look for opportunities to negotiate rent or find roommates. If buying, use a 20% down payment to avoid PMI and get better rates." },
  { keywords:['retire','retirement'], response: "Start retirement savings as early as possible — compound interest is powerful. Aim for 15% of income. Take full advantage of any employer match (it's free money). The earlier you start, the less you need to save monthly." },
  { keywords:['tip','advice','help'], response: "Top financial tips: (1) Track every expense. (2) Live below your means. (3) Build an emergency fund. (4) Eliminate high-interest debt. (5) Invest early and consistently. (6) Review your finances monthly." }
];

function getBotResponse(msg) {
  const lower = msg.toLowerCase();

  // Check for data-based answers
  const totalIncome  = transactions.filter(t => t.type === 'income').reduce((s,t) => s+t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s,t) => s+t.amount, 0);
  const net          = totalIncome - totalExpense;

  if (/how (am i|doing|is my)/i.test(lower)) {
    if (!transactions.length) return "You haven't added any transactions yet. Start by adding your income and expenses to get a full picture.";
    const rate = totalIncome > 0 ? ((net / totalIncome) * 100).toFixed(1) : 0;
    return `Based on your data: Income ${fmt(totalIncome)}, Expenses ${fmt(totalExpense)}, Net ${fmt(net)}, Savings rate ${rate}%. ${rate >= 20 ? "You're doing great!" : "There's room to improve your savings rate."}`;
  }

  if (/balance|net worth|how much/i.test(lower)) {
    return transactions.length
      ? `Your current net balance is ${fmt(net)} (Income: ${fmt(totalIncome)}, Expenses: ${fmt(totalExpense)}).`
      : "Add transactions first to see your balance.";
  }

  for (const { keywords, response } of CHAT_RESPONSES) {
    if (keywords.some(kw => lower.includes(kw))) return response;
  }

  return "That's a great question! For personalised advice, I recommend: tracking all transactions, reviewing your budget categories, and checking the Adviser tab for insights based on your data. What specific aspect of your finances would you like help with?";
}

const chatBox   = document.getElementById('chatBox');
const chatInput = document.getElementById('chatInput');
const chatSend  = document.getElementById('chatSend');

function appendMessage(text, who) {
  const div = document.createElement('div');
  div.className = `chat-msg ${who}`;
  div.textContent = text;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function sendChat() {
  const msg = chatInput.value.trim();
  if (!msg) return;
  appendMessage(msg, 'user');
  chatInput.value = '';
  setTimeout(() => appendMessage(getBotResponse(msg), 'bot'), 400);
}

chatSend.addEventListener('click', sendChat);
chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); });

// Initial bot greeting
setTimeout(() => {
  appendMessage("👋 Hi! I'm your financial adviser. Ask me anything about budgeting, saving, investing, or review your financial health. Type a question below!", 'bot');
}, 300);

// ===== UTILITY =====

function escHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function formatDate(dateStr) {
  const [y,m,d] = dateStr.split('-');
  return new Date(y, m-1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ===== INIT =====

(function init() {
  // Set default filter month to current month
  document.getElementById('filterMonth').value = currentMonthKey();

  // Populate category filter
  setupFilterCategoryOptions();

  // Populate budget category select
  populateCategorySelect(budgetCatSel, 'expense');

  // Initial render
  renderDashboard();
})();
