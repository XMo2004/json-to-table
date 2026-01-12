document.addEventListener('DOMContentLoaded', () => {
    const jsonInput = document.getElementById('jsonInput');
    const convertBtn = document.getElementById('convertBtn');
    const tableContainer = document.getElementById('tableContainer');
    const flattenToggle = document.getElementById('flattenToggle');
    const jsonStatus = document.getElementById('jsonStatus');
    const copyBtn = document.getElementById('copyBtn');
    const copyJsonBtn = document.getElementById('copyJsonBtn');
    const exportCsv = document.getElementById('exportCsv');
    const clearAll = document.getElementById('clearAll');
    const loadSample = document.getElementById('loadSample');
    const themeToggle = document.getElementById('themeToggle');
    const toast = document.getElementById('toast');

    let currentTableData = null; // { headers, rows } where rows are the data objects

    // --- Utility Functions ---

    const showToast = (message, duration = 3000) => {
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), duration);
    };

    const updateStatus = () => {
        const val = jsonInput.value.trim();
        if (!val) {
            jsonStatus.textContent = '空';
            jsonStatus.className = 'status-indicator';
            return;
        }
        try {
            JSON.parse(val);
            jsonStatus.textContent = 'JSON 合法';
            jsonStatus.className = 'status-indicator ready';
        } catch (e) {
            jsonStatus.textContent = 'JSON 无效';
            jsonStatus.className = 'status-indicator error';
        }
    };

    // Recursive flattening logic
    const flattenObject = (obj, prefix = '') => {
        let items = {};
        for (const [key, value] of Object.entries(obj)) {
            const newKey = prefix ? `${prefix}.${key}` : key;
            if (value && typeof value === 'object' && !Array.isArray(value)) {
                Object.assign(items, flattenObject(value, newKey));
            } else if (Array.isArray(value)) {
                items[newKey] = JSON.stringify(value);
            } else {
                items[newKey] = value;
            }
        }
        return items;
    };

    // Function to unflatten dot-notation keys back into objects
    const unflattenObject = (data) => {
        const result = {};
        for (const [key, value] of Object.entries(data)) {
            const keys = key.split('.');
            let current = result;
            for (let i = 0; i < keys.length; i++) {
                const k = keys[i];
                if (i === keys.length - 1) {
                    // Try to parse JSON for arrays or nested objects that weren't flattened
                    try {
                        if (typeof value === 'string' && (value.startsWith('[') || value.startsWith('{'))) {
                            current[k] = JSON.parse(value);
                        } else {
                            current[k] = value;
                        }
                    } catch (e) {
                        current[k] = value;
                    }
                } else {
                    current[k] = current[k] || {};
                    current = current[k];
                }
            }
        }
        return result;
    };

    const processData = (data) => {
        if (!Array.isArray(data)) {
            data = [data];
        }

        const isFlatten = flattenToggle.checked;
        const processed = data.map(item => {
            if (typeof item !== 'object' || item === null) return { value: item };
            return isFlatten ? flattenObject(item) : item;
        });

        // Collect all unique keys
        const keys = new Set();
        processed.forEach(item => {
            Object.keys(item).forEach(key => keys.add(key));
        });

        return {
            headers: Array.from(keys),
            rows: processed
        };
    };

    const renderTable = (data) => {
        if (!data.headers.length) {
            tableContainer.innerHTML = '<div class="empty-state"><p>无数据可显示</p></div>';
            toggleOutputButtons(true);
            return;
        }

        const table = document.createElement('table');
        const thead = document.createElement('thead');
        const trHead = document.createElement('tr');

        data.headers.forEach(header => {
            const th = document.createElement('th');
            th.textContent = header;
            trHead.appendChild(th);
        });
        thead.appendChild(trHead);
        table.appendChild(thead);

        const tbody = document.createElement('tbody');
        data.rows.forEach((row, rowIndex) => {
            const tr = document.createElement('tr');
            data.headers.forEach(header => {
                const td = document.createElement('td');
                const val = row[header];
                td.textContent = (val === undefined || val === null) ? '' : val;
                td.contentEditable = "true";
                td.addEventListener('blur', (e) => {
                    const newValue = e.target.textContent;
                    // Attempt to maintain data type
                    let typedValue = newValue;
                    if (newValue === 'true') typedValue = true;
                    else if (newValue === 'false') typedValue = false;
                    else if (!isNaN(newValue) && newValue !== '') typedValue = Number(newValue);

                    currentTableData.rows[rowIndex][header] = typedValue;
                });
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);

        tableContainer.innerHTML = '';
        tableContainer.appendChild(table);

        toggleOutputButtons(false);
        currentTableData = data;
    };

    const toggleOutputButtons = (disabled) => {
        copyBtn.disabled = disabled;
        copyJsonBtn.disabled = disabled;
        exportCsv.disabled = disabled;
    };

    // --- Event Handlers ---

    jsonInput.addEventListener('input', updateStatus);

    convertBtn.addEventListener('click', () => {
        const rawJson = jsonInput.value.trim();
        if (!rawJson) {
            showToast('请先输入 JSON 数据。');
            return;
        }

        try {
            const data = JSON.parse(rawJson);
            const processed = processData(data);
            renderTable(processed);
            showToast('表格生成成功！');
        } catch (e) {
            showToast('JSON 格式无效，请检查数据。');
        }
    });

    clearAll.addEventListener('click', () => {
        jsonInput.value = '';
        tableContainer.innerHTML = `<div class="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="3" y1="9" x2="21" y2="9"></line>
                <line x1="9" y1="21" x2="9" y2="9"></line>
            </svg>
            <p>等待数据输入... 粘贴 JSON 并点击转换。</p>
        </div>`;
        updateStatus();
        toggleOutputButtons(true);
        currentTableData = null;
    });

    loadSample.addEventListener('click', () => {
        const sample = [
            {
                "id": 1,
                "用户": { "姓名": "张三", "邮箱": "zhangsan@example.com" },
                "详情": { "角色": "管理员", "启用": true },
                "标签": ["重要", "员工"]
            },
            {
                "id": 2,
                "用户": { "姓名": "李四", "邮箱": "lisi@example.com" },
                "详情": { "角色": "普通用户", "启用": false },
                "标签": ["新用户"]
            }
        ];
        jsonInput.value = JSON.stringify(sample, null, 2);
        updateStatus();
    });

    copyJsonBtn.addEventListener('click', () => {
        if (!currentTableData) return;

        const isFlatten = flattenToggle.checked;
        const result = currentTableData.rows.map(row => {
            return isFlatten ? unflattenObject(row) : row;
        });

        const jsonStr = JSON.stringify(result.length === 1 ? result[0] : result, null, 2);
        navigator.clipboard.writeText(jsonStr).then(() => {
            showToast('修改后的 JSON 已复制到剪贴板');
        });
    });

    copyBtn.addEventListener('click', () => {
        if (!currentTableData) return;

        let text = currentTableData.headers.join('\t') + '\n';
        currentTableData.rows.forEach(row => {
            text += currentTableData.headers.map(h => row[h] === undefined ? '-' : row[h]).join('\t') + '\n';
        });

        navigator.clipboard.writeText(text).then(() => {
            showToast('表格已复制到剪贴板 (TSV 格式)');
        });
    });

    exportCsv.addEventListener('click', () => {
        if (!currentTableData) return;

        const escapeCsv = (val) => {
            if (val === null || val === undefined) return '""';
            const str = String(val);
            return `"${str.replace(/"/g, '""')}"`;
        };

        let csv = currentTableData.headers.map(escapeCsv).join(',') + '\n';
        currentTableData.rows.forEach(row => {
            csv += currentTableData.headers.map(h => escapeCsv(row[h])).join(',') + '\n';
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'json_export_modified.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('CSV 文件已下载。');
    });

    // Theme Toggle Logic
    themeToggle.addEventListener('click', () => {
        const body = document.body;
        const sunIcon = themeToggle.querySelector('.sun-icon');
        const moonIcon = themeToggle.querySelector('.moon-icon');

        if (body.classList.contains('dark-mode')) {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
            showToast('已切换至浅色模式');
        } else {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
            showToast('已切换至深色模式');
        }
    });

    // Set initial theme
    document.body.classList.add('dark-mode');
});
