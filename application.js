// Глобальные переменные
let dictionaryData = [];
let currentSearchTerm = '';
let currentPage = 1;
let itemsPerPage = 20;
let filteredData = [];

// Запуск
document.addEventListener('DOMContentLoaded', (e) => {
    const searchInput = document.getElementById('searchInput');
    const loader = document.getElementById('loader');
    const notFound = document.getElementById('notFound');
    
    console.log('Search input:', searchInput);
    loadDictionary();

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        currentSearchTerm = query;
        currentPage = 1; // Сбрасываем на первую страницу при новом поиске
        filterData(query);
    });
});

// Загрузка данных
async function loadDictionary() {
    try {
        // Путь к вашему JSON файлу
        const response = await fetch('data/dictionary.json');
        if (!response.ok) throw new Error('Ошибка загрузки данных');
        
        dictionaryData = await response.json();
        
        const loader = document.getElementById('loader');
        loader.classList.add('hidden');
        
        // Инициализируем отфильтрованные данные всеми записями
        filteredData = [...dictionaryData];
        
        // Показываем первые 20 слов при загрузке
        updateDisplay();
        
        console.log(`Загружено ${dictionaryData.length} записей`);
    } catch (error) {
        console.error(error);
        const loader = document.getElementById('loader');
        loader.innerHTML = `<p class="text-red-500">Ошибка: ${error.message}</p>`;
    }
}

// Функция фильтрации данных (отдельно от пагинации)
function filterData(query) {
    if (!query) {
        // Если запрос пустой, показываем все слова
        filteredData = [...dictionaryData];
    } else {
        filteredData = dictionaryData.filter(item => {
            // Проверяем основное слово
            const headword = item.headword?.toLowerCase() || '';
            if (headword.includes(query)) return true;
            
            // Проверяем подзаголовок
            if (item.subheadword?.toLowerCase().includes(query)) return true;
            
            // Проверяем основу глагола
            if (item.verb_stem?.toLowerCase().includes(query)) return true;
            
            // Проверяем часть речи
            if (item.part_of_speech?.toLowerCase().includes(query)) return true;
            
            // Проверяем грамматические теги
            if (item.grammar_tags?.toLowerCase().includes(query)) return true;
            
            // Поиск по значениям (meanings)
            if (item.meanings && Array.isArray(item.meanings)) {
                const meaningMatch = item.meanings.some(meaning => {
                    return (
                        meaning.definition?.toLowerCase().includes(query) ||
                        meaning.translation?.toLowerCase().includes(query) ||
                        meaning.meaning_reference?.toLowerCase().includes(query) ||
                        meaning.semantic_tags?.toLowerCase().includes(query) ||
                        
                        // Поиск по примерам внутри meaning
                        (meaning.examples && meaning.examples.some(example => 
                            example.original?.toLowerCase().includes(query) ||
                            example.source?.toLowerCase().includes(query)
                        ))
                    );
                });
                if (meaningMatch) return true;
            }
            
            // Поиск по фразеологии (phraseology)
            if (item.phraseology && Array.isArray(item.phraseology)) {
                const phraseMatch = item.phraseology.some(phrase => 
                    phrase.phrase?.toLowerCase().includes(query) ||
                    phrase.meaning_translation?.toLowerCase().includes(query)
                );
                if (phraseMatch) return true;
            }
            
            return false;
        });
    }
    
    // Обновляем отображение с новыми отфильтрованными данными
    updateDisplay();
}

// Функция обновления отображения (рендер + пагинация)
function updateDisplay() {
    renderDictionary();
    renderPagination();
}

// Рендеринг пагинации
function renderPagination() {
    const paginationContainer = document.getElementById('pagination');
    if (!paginationContainer) return;
    
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    
    if (totalPages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }
    
    let paginationHtml = '<div class="flex justify-center items-center space-x-2 mt-6 flex-wrap gap-2">';
    
    // Кнопка "Предыдущая"
    paginationHtml += `
        <button 
            class="px-4 py-2 rounded-lg ${currentPage === 1 ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-blue-500 text-white hover:bg-blue-600'}"
            ${currentPage === 1 ? 'disabled' : ''}
            onclick="changePage(${currentPage - 1})"
        >
            ← Предыдущая
        </button>
    `;
    
    // Номера страниц
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    if (startPage > 1) {
        paginationHtml += `<button class="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300" onclick="changePage(1)">1</button>`;
        if (startPage > 2) {
            paginationHtml += `<span class="px-2 text-gray-500">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHtml += `
            <button 
                class="px-4 py-2 rounded-lg ${currentPage === i ? 'bg-blue-500 text-white' : 'bg-gray-200 hover:bg-gray-300'}"
                onclick="changePage(${i})"
            >
                ${i}
            </button>
        `;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHtml += `<span class="px-2 text-gray-500">...</span>`;
        }
        paginationHtml += `<button class="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300" onclick="changePage(${totalPages})">${totalPages}</button>`;
    }
    
    // Кнопка "Следующая"
    paginationHtml += `
        <button 
            class="px-4 py-2 rounded-lg ${currentPage === totalPages ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-blue-500 text-white hover:bg-blue-600'}"
            ${currentPage === totalPages ? 'disabled' : ''}
            onclick="changePage(${currentPage + 1})"
        >
            Следующая →
        </button>
    `;
    
    paginationHtml += '</div>';
    
    // Добавляем информацию о количестве записей
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, filteredData.length);
    paginationHtml += `
        <div class="text-center text-sm text-gray-500 mt-4">
            Показано ${startItem}-${endItem} из ${filteredData.length} записей
            ${currentSearchTerm ? `(найдено по запросу "${currentSearchTerm}")` : ''}
        </div>
    `;
    
    // Добавляем кнопки для изменения количества записей на странице
    paginationHtml += `
        <div class="flex justify-center items-center space-x-2 mt-4">
            <span class="text-sm text-gray-500">Показывать по:</span>
            ${[10, 20, 50, 100].map(count => `
                <button 
                    class="px-3 py-1 rounded-lg text-sm ${itemsPerPage === count ? 'bg-blue-500 text-white' : 'bg-gray-200 hover:bg-gray-300'}"
                    onclick="setItemsPerPage(${count})"
                >
                    ${count}
                </button>
            `).join('')}
        </div>
    `;
    
    paginationContainer.innerHTML = paginationHtml;
}

// Функция смены страницы
function changePage(newPage) {
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);
    if (newPage < 1 || newPage > totalPages) return;
    
    currentPage = newPage;
    renderDictionary();
    renderPagination();
    
    // Плавный скролл к началу списка
    document.getElementById('dictionaryList').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Рендеринг списка
function renderDictionary() {
    const listContainer = document.getElementById('dictionaryList');
    const notFound = document.getElementById('notFound');
    
    listContainer.innerHTML = '';
    
    if (filteredData.length === 0) {
        notFound.classList.remove('hidden');
        return;
    }
    
    notFound.classList.add('hidden');
    
    // Вычисляем начальный и конечный индексы для текущей страницы
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredData.length);
    
    // Берем только записи для текущей страницы
    const pageData = filteredData.slice(startIndex, endIndex);
    
    pageData.forEach(item => {
        const card = createEntryCard(item);
        listContainer.appendChild(card);
    });
    
    // Подсвечиваем найденные термины, если есть поиск
    if (currentSearchTerm) {
        highlightSearchTerms(currentSearchTerm);
    }
}

// Создание карточки для одной записи
function createEntryCard(entry) {
    const card = document.createElement('div');
    card.className = 'glass-card rounded-2xl border border-inherit shadow-sm hover:shadow-md transition-shadow cursor-pointer';
    card.setAttribute('data-expanded', 'false');
    
    // Уникальный ID для карточки (на основе headword и индекса)
    const cardId = `card-${entry.headword}-${Date.now()}-${Math.random()}`.replace(/[^a-zA-Z0-9]/g, '-');
    card.id = cardId;
    
    // Формируем заголовок
    let titleParts = [entry.headword];
    if (entry.homonym_index) {
        titleParts.push(`<sup class="text-sm text-gray-500">${entry.homonym_index}</sup>`);
    }
    if (entry.subheadword) {
        titleParts.push(`<span class="text-lg text-gray-600 ml-2">${entry.subheadword}</span>`);
    }
    
    // Грамматическая информация в шапке (только краткая для свернутого вида)
    let grammarBadges = [];
    if (entry.part_of_speech) {
        grammarBadges.push(`<span class="inline-block bg-gray-100 rounded-full px-2 py-0.5 text-xs">${entry.part_of_speech}</span>`);
    }
    
    // Собираем HTML для свернутой карточки
    let html = `
        <div class="p-4" onclick="toggleCard('${cardId}')">
            <div class="flex items-center justify-between">
                <div class="flex items-center flex-wrap gap-2">
                    <h2 class="text-xl font-bold text-blue-800">${titleParts.join('')}</h2>
                    ${grammarBadges.length ? `<div class="flex flex-wrap gap-1">${grammarBadges.join('')}</div>` : ''}
                </div>
                <div class="flex items-center">
                    <span class="text-sm text-gray-400 mr-2">подробнее</span>
                    <svg class="w-5 h-5 text-gray-500 transform transition-transform" id="arrow-${cardId}" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </div>
            
            <!-- Краткий предпросмотр (первое значение или перевод) -->
            <div class="mt-2 text-sm text-gray-600 line-clamp-1">
                ${getPreviewText(entry)}
            </div>
        </div>
        
        <!-- Развернутое содержимое (скрыто по умолчанию) -->
        <div class="expanded-content hidden p-4 pt-0 border-t border-gray-100 mt-2" id="content-${cardId}">
            ${getExpandedContent(entry)}
        </div>
    `;
    
    card.innerHTML = html;
    return card;
}

// Функция для получения текста предпросмотра
function getPreviewText(entry) {
    // Пробуем получить первое значение или перевод
    if (entry.meanings && entry.meanings.length > 0) {
        const firstMeaning = entry.meanings[0];
        if (firstMeaning.translation) {
            return firstMeaning.translation;
        }
        if (firstMeaning.definition) {
            return firstMeaning.definition.substring(0, 100) + '...';
        }
    }
    
    // Если нет значений, пробуем фразеологию
    if (entry.phraseology && entry.phraseology.length > 0) {
        return entry.phraseology[0].phrase;
    }
    
    return 'Нет дополнительной информации';
}

// Функция для получения развернутого содержимого
function getExpandedContent(entry) {
    let html = '';
    
    // Грамматическая информация полная
    let grammarBadges = [];
    if (entry.part_of_speech) {
        grammarBadges.push(`<span class="inline-block bg-gray-100 rounded-full px-3 py-1 text-sm mr-2">${entry.part_of_speech}</span>`);
    }
    if (entry.grammar_tags) {
        grammarBadges.push(`<span class="inline-block bg-blue-50 text-blue-700 rounded-full px-3 py-1 text-sm mr-2">${entry.grammar_tags}</span>`);
    }
    if (entry.verb_stem) {
        grammarBadges.push(`<span class="inline-block bg-green-50 text-green-700 rounded-full px-3 py-1 text-sm">основа: ${entry.verb_stem}</span>`);
    }
    
    if (grammarBadges.length) {
        html += `<div class="flex flex-wrap gap-2 mb-4">${grammarBadges.join('')}</div>`;
    }
    
    // Значения (meanings)
    if (entry.meanings && entry.meanings.length > 0) {
        html += '<div class="mb-6">';
        html += '<h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Значения</h3>';
        
        entry.meanings.forEach((meaning, idx) => {
            let meaningHeader = '';
            if (meaning.meaning_number || meaning.meaning_reference) {
                meaningHeader = `<div class="font-medium text-gray-700 mb-1">
                    ${meaning.meaning_number ? `№${meaning.meaning_number}` : ''}
                    ${meaning.meaning_reference ? `<span class="text-blue-600 ml-2">${meaning.meaning_reference}</span>` : ''}
                </div>`;
            }
            
            html += `<div class="mb-4 p-3 bg-gray-50 rounded-lg">`;
            html += meaningHeader;
            
            if (meaning.definition) {
                html += `<div class="mb-2"><span class="font-medium">Определение:</span> ${meaning.definition}</div>`;
            }
            
            if (meaning.translation) {
                html += `<div class="mb-2"><span class="font-medium">Перевод:</span> ${meaning.translation}</div>`;
            }
            
            if (meaning.semantic_tags) {
                html += `<div class="text-sm text-gray-500 mb-2">🏷️ ${meaning.semantic_tags}</div>`;
            }
            
            // Примеры внутри meaning
            if (meaning.examples && meaning.examples.length > 0) {
                html += '<div class="mt-3 pl-3 border-l-2 border-blue-200">';
                meaning.examples.forEach(example => {
                    html += `<div class="mb-2 text-sm">`;
                    html += `<div class="italic">"${example.original}"</div>`;
                    if (example.source) {
                        html += `<div class="text-xs text-gray-400">— ${example.source}</div>`;
                    }
                    html += `</div>`;
                });
                html += '</div>';
            }
            
            html += `</div>`;
        });
        
        html += '</div>';
    }
    
    // Фразеология (phraseology)
    if (entry.phraseology && entry.phraseology.length > 0) {
        html += '<div class="mb-6">';
        html += '<h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Фразеология</h3>';
        
        entry.phraseology.forEach(phrase => {
            html += `<div class="mb-3 p-3 bg-amber-50 rounded-lg">`;
            html += `<div class="font-medium">${phrase.phrase}</div>`;
            html += `<div class="text-gray-600">${phrase.meaning_translation}</div>`;
            html += `</div>`;
        });
        
        html += '</div>';
    }
    
    return html;
}

// Функция для сворачивания/разворачивания карточки
function toggleCard(cardId) {
    const card = document.getElementById(cardId);
    const content = document.getElementById(`content-${cardId}`);
    const arrow = document.getElementById(`arrow-${cardId}`);
    
    if (!card || !content || !arrow) return;
    
    const isExpanded = card.getAttribute('data-expanded') === 'true';
    
    if (isExpanded) {
        // Сворачиваем
        content.classList.add('hidden');
        arrow.classList.remove('rotate-180');
        card.setAttribute('data-expanded', 'false');
    } else {
        // Разворачиваем
        content.classList.remove('hidden');
        arrow.classList.add('rotate-180');
        card.setAttribute('data-expanded', 'true');
    }
}

// Функция для подсветки найденных терминов
function highlightSearchTerms(term) {
    if (!term || term.length < 2) return;
    
    const cards = document.querySelectorAll('#dictionaryList .glass-card');
    const regex = new RegExp(`(${term})`, 'gi');
    
    cards.forEach(card => {
        // Проходим по всем текстовым узлам внутри карточки
        const textNodes = getTextNodes(card);
        textNodes.forEach(node => {
            const parent = node.parentNode;
            if (parent.nodeName === 'SCRIPT' || parent.nodeName === 'STYLE') return;
            
            const text = node.textContent;
            if (regex.test(text)) {
                const span = document.createElement('span');
                span.innerHTML = text.replace(regex, '<span class="bg-yellow-200 font-medium">$1</span>');
                parent.replaceChild(span, node);
            }
        });
    });
}

// Вспомогательная функция для получения всех текстовых узлов
function getTextNodes(element) {
    const textNodes = [];
    const walk = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null, false);
    let node;
    while (node = walk.nextNode()) {
        textNodes.push(node);
    }
    return textNodes;
}

// Функция для изменения количества элементов на странице
function setItemsPerPage(count) {
    itemsPerPage = count;
    currentPage = 1; // Сбрасываем на первую страницу
    renderDictionary();
    renderPagination();
}

// Добавляем стили для анимации
const style = document.createElement('style');
style.textContent = `
    .glass-card {
        transition: all 0.2s ease;
    }
    
    .rotate-180 {
        transform: rotate(180deg);
    }
    
    .line-clamp-1 {
        display: -webkit-box;
        -webkit-line-clamp: 1;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }
    
    .expanded-content {
        animation: slideDown 0.2s ease-out;
    }
    
    @keyframes slideDown {
        from {
            opacity: 0;
            transform: translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
`;
document.head.appendChild(style);