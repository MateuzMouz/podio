// Link da planilha para exportação JSON via GViz
const SPREADSHEET_ID = '1cpxflTHE6C32qfJLFZ9lAvkSitgkkOU3-luVHUZVknw';
const URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:json`;

async function fetchData() {
    try {
        const response = await fetch(URL);
        const text = await response.text();

        // O GViz retorna um formato específico: /*O_o*/google.visualization.Query.setResponse({...});
        const jsonData = JSON.parse(text.substring(47).slice(0, -2));
        processData(jsonData.table);
    } catch (error) {
        console.error('Erro ao buscar dados:', error);
        document.getElementById('loading').innerHTML = '<p style="color: #ef4444;">Erro ao carregar dados. Verifique a conexão.</p>';
    }
}

function processData(table) {
    const rows = table.rows;
    const stats = {};
    const statusCounts = {
        'Certo': 0,
        'Inadimplente': 0,
        'Outros': 0
    };
    let totalInadimplentes = 0;

    // Mapeamento das colunas baseado na análise prévia:
    // D (Index 3): Atendente Call
    // E (Index 4): Cadastro (Status Inadimplente)
    // G (Index 6): Configurado

    rows.forEach(row => {
        const atendente = row.c[3] ? row.c[3].v : 'Não Informado';
        const cadastroStatus = row.c[4] ? row.c[4].v : 'Não Informado';

        // Contagem de Atendentes
        if (atendente && atendente !== 'Atendente Call') {
            if (!stats[atendente]) {
                stats[atendente] = 0;
            }
            stats[atendente]++;
        }

        // Contagem de Inadimplentes e Status
        if (cadastroStatus === 'Inadimplente') {
            totalInadimplentes++;
            statusCounts['Inadimplente']++;
        } else if (cadastroStatus === 'Certo') {
            statusCounts['Certo']++;
        } else if (cadastroStatus !== 'Cadastro') {
            statusCounts['Outros']++;
        }
    });

    const atendentesCount = Object.keys(stats).length;
    renderStatsCards(rows.length, atendentesCount, totalInadimplentes);
    renderTable(table);
    renderCharts(stats, statusCounts);
}

function renderStatsCards(totalRows, atendentesCount, totalInadimplentes) {
    // Atualizar Cards
    document.getElementById('total-registros').textContent = totalRows;
    document.getElementById('total-atendentes').textContent = atendentesCount;
    document.getElementById('total-inadimplentes').textContent = totalInadimplentes;
}

function renderTable(table) {
    const tableHead = document.getElementById('table-head');
    const tableBody = document.getElementById('table-body');

    // Renderizar Cabeçalho
    let headerHtml = '<tr>';
    table.cols.forEach(col => {
        headerHtml += `<th>${col.label || col.id}</th>`;
    });
    headerHtml += '</tr>';
    tableHead.innerHTML = headerHtml;

    // Renderizar Dados
    tableBody.innerHTML = '';
    table.rows.forEach(row => {
        const tr = document.createElement('tr');
        row.c.forEach(cell => {
            const val = cell ? (cell.f ? cell.f : cell.v) : '';
            const td = document.createElement('td');

            // Estilo especial para status
            if (val === 'Inadimplente') {
                td.innerHTML = `<span class="badge" style="background: rgba(239, 68, 68, 0.1); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.2);">${val}</span>`;
            } else if (val === 'Certo') {
                td.innerHTML = `<span class="badge badge-success">${val}</span>`;
            } else {
                td.textContent = val !== null ? val : '';
            }
            tr.appendChild(td);
        });
        tableBody.appendChild(tr);
    });

    // Mostrar conteúdo
    document.getElementById('loading').style.display = 'none';
    document.getElementById('content').style.display = 'block';
}

function renderCharts(stats, statusCounts) {
    // Bar Chart: Configurações por Atendente
    const barCtx = document.getElementById('barChart').getContext('2d');
    const atendentesLabels = Object.keys(stats).sort((a, b) => stats[b] - stats[a]).slice(0, 10);
    const atendentesData = atendentesLabels.map(label => stats[label]);

    new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: atendentesLabels,
            datasets: [{
                label: 'Configurações',
                data: atendentesData,
                backgroundColor: 'rgba(56, 189, 248, 0.6)',
                borderColor: 'rgba(56, 189, 248, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true, grid: { color: 'rgba(255, 255, 255, 0.1)' } },
                x: { grid: { display: false } }
            },
            plugins: { legend: { display: false } }
        }
    });

    // Pie Chart: Distribuição de Cadastro
    const pieCtx = document.getElementById('pieChart').getContext('2d');
    new Chart(pieCtx, {
        type: 'pie',
        data: {
            labels: Object.keys(statusCounts),
            datasets: [{
                data: Object.values(statusCounts),
                backgroundColor: [
                    'rgba(34, 197, 94, 0.6)',
                    'rgba(239, 68, 68, 0.6)',
                    'rgba(148, 163, 184, 0.6)'
                ],
                borderColor: [
                    'rgba(34, 197, 94, 1)',
                    'rgba(239, 68, 68, 1)',
                    'rgba(148, 163, 184, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#f1f5f9' }
                }
            }
        }
    });
}

// Inicializar
fetchData();
