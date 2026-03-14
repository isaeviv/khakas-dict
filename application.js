
// Запуск
document.addEventListener('DOMContentLoaded',(e) => {
  let dictionaryData = [];
  const searchInput = document.getElementById('searchInput');
  const loader = document.getElementById('loader');
  const notFound = document.getElementById('notFound');
  console.log(searchInput)
  loadDictionary();

  searchInput.addEventListener('input', (e) => {
    searchWord(e.target.value.toLowerCase().trim())
  });
})

// Загрузка данных
async function loadDictionary() {
    try {
        // Путь к вашему JSON файлу
        const response = await fetch('data/dict_sample.json');
        if (!response.ok) throw new Error('Ошибка загрузки данных');
        
        dictionaryData = await response.json();
        
        loader.classList.add('hidden');
        renderDictionary(dictionaryData);
    } catch (error) {
        console.error(error);
        loader.innerHTML = `<p class="text-red-500">Ошибка: ${error.message}</p>`;
    }
}

// Рендеринг списка
function renderDictionary(data) {
    let listContainer = document.getElementById('dictionaryList');
    listContainer.innerHTML = '';
    
    if (data.length === 0) {
        notFound.classList.remove('hidden');
        return;
    }
    
    notFound.classList.add('hidden');
    
    data.forEach(item => {
        // Новая структура: { word: "...", data: { ... } }
        const word = item.word;
        const wordData = item.data;
        
        if (!wordData) return; // пропускаем, если данных нет
        
        const card = document.createElement('div');
        card.className = 'glass-card p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow';
        
        // Собираем HTML-контент из структурированных данных
        let contentHtml = '';
        
        // 1. Переводы
        if (wordData.translations && wordData.translations.length > 0) {
            contentHtml += '<div class="mb-4">';
            contentHtml += '<h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Значения</h3>';
            
            wordData.translations.forEach(trans => {
                let translationText = trans.translation;
                if (trans.note) {
                    translationText += ` <span class="text-sm text-gray-400 italic">(${trans.note})</span>`;
                }
                contentHtml += `<div class="mb-1">• ${translationText}</div>`;
            });
            
            contentHtml += '</div>';
        }
        
        // 2. Грамматика
        if (wordData.grammar) {
            contentHtml += '<div class="mb-4 text-sm text-gray-600">';
            contentHtml += `<span class="inline-block bg-gray-100 rounded-full px-3 py-1 mr-2">${wordData.grammar.part_of_speech || '?'}</span>`;
            
            if (wordData.grammar.details) {
                Object.entries(wordData.grammar.details).forEach(([key, value]) => {
                    if (value === true) {
                        contentHtml += `<span class="inline-block bg-blue-50 text-blue-700 rounded-full px-3 py-1 mr-2">${key}</span>`;
                    } else if (value && typeof value === 'string') {
                        contentHtml += `<span class="inline-block bg-blue-50 text-blue-700 rounded-full px-3 py-1 mr-2">${key}: ${value}</span>`;
                    }
                });
            }
            
            if (wordData.grammar.notes) {
                contentHtml += `<div class="mt-2 text-gray-500 italic">${wordData.grammar.notes}</div>`;
            }
            
            contentHtml += '</div>';
        }
        
        // 3. Составные формы (если есть)
        if (wordData.compound_forms && wordData.compound_forms.length > 0) {
            contentHtml += '<div class="mb-4">';
            contentHtml += '<h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Составные формы</h3>';
            
            wordData.compound_forms.forEach(form => {
                let typeBadge = '';
                if (form.type) {
                    const typeLabels = {
                        'compound_noun': 'сущ.',
                        'expression': 'выражение'
                    };
                    typeBadge = `<span class="text-xs bg-gray-100 px-2 py-0.5 rounded ml-2">${typeLabels[form.type] || form.type}</span>`;
                }
                
                contentHtml += `<div class="mb-2">`;
                contentHtml += `<div><span class="font-medium">${form.form}</span>${typeBadge}</div>`;
                contentHtml += `<div class="text-gray-600 ml-2">— ${form.translation}</div>`;
                contentHtml += `</div>`;
            });
            
            contentHtml += '</div>';
        }
        
        // 4. Примеры
        if (wordData.examples && wordData.examples.length > 0) {
            contentHtml += '<div class="mb-4">';
            contentHtml += '<h3 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Примеры</h3>';
            
            wordData.examples.forEach(example => {
                contentHtml += `<div class="mb-3 p-3 bg-gray-50 rounded-lg">`;
                contentHtml += `<div class="font-medium">${example.text}</div>`;
                contentHtml += `<div class="text-gray-600">${example.translation}</div>`;
                if (example.note) {
                    contentHtml += `<div class="text-xs text-gray-400 italic mt-1">${example.note}</div>`;
                }
                contentHtml += `</div>`;
            });
            
            contentHtml += '</div>';
        }
        
        // 5. Ссылки "см. также"
        if (wordData.see_also && wordData.see_also.length > 0) {
            contentHtml += '<div class="mt-4 pt-3 border-t border-gray-200 text-sm">';
            contentHtml += '<span class="text-gray-500">См. также: </span>';
            contentHtml += wordData.see_also.map(ref => 
                `<button class="text-blue-600 hover:text-blue-800 hover:underline mx-1" onclick="searchWord('${ref}')">${ref}</button>`
            ).join(', ');
            contentHtml += '</div>';
        }
        
        // 6. Произношение/этимология (если есть)
        if (wordData.pronunciation || wordData.etymology) {
            contentHtml += '<div class="mt-4 pt-3 border-t border-gray-200 text-sm text-gray-500">';
            if (wordData.pronunciation) {
                contentHtml += `<div>🔊 ${wordData.pronunciation}</div>`;
            }
            if (wordData.etymology) {
                contentHtml += `<div>📚 ${wordData.etymology}</div>`;
            }
            contentHtml += '</div>';
        }
        
        // Варианты слова (если есть)
        if (wordData.variants && wordData.variants.length > 0) {
            const variantText = wordData.variants.join(', ');
            contentHtml = `<div class="text-sm text-gray-500 mb-2">Варианты: ${variantText}</div>` + contentHtml;
        }
        
        card.innerHTML = `
            <h2 class="text-2xl font-bold text-blue-800 mb-3">${word}</h2>
            <div class="prose prose-blue max-w-none text-gray-700">
                ${contentHtml || '<span class="text-gray-400">Нет данных</span>'}
            </div>
        `;
        
        listContainer.appendChild(card);
    });
}

function searchWord(query) {
  const filtered = dictionaryData.filter(item => {
      const word = item.word.toLowerCase();
      const wordData = item.data;
      
      if (!wordData) return false;
      
      // Поиск по самому слову
      if (word.includes(query)) return true;
      
      // Поиск по переводам
      if (wordData.translations) {
          const translationMatch = wordData.translations.some(trans => 
              trans.translation.toLowerCase().includes(query) ||
              (trans.note && trans.note.toLowerCase().includes(query))
          );
          if (translationMatch) return true;
      }
      
      // Поиск по составным формам
      if (wordData.compound_forms) {
          const compoundMatch = wordData.compound_forms.some(form => 
              form.form.toLowerCase().includes(query) ||
              form.translation.toLowerCase().includes(query)
          );
          if (compoundMatch) return true;
      }
      
      // Поиск по примерам
      if (wordData.examples) {
          const exampleMatch = wordData.examples.some(ex => 
              ex.text.toLowerCase().includes(query) ||
              ex.translation.toLowerCase().includes(query) ||
              (ex.note && ex.note.toLowerCase().includes(query))
          );
          if (exampleMatch) return true;
      }
      
      // Поиск по грамматическим заметкам
      if (wordData.grammar && wordData.grammar.notes) {
          if (wordData.grammar.notes.toLowerCase().includes(query)) return true;
      }
      
      // Поиск по вариантам слова
      if (wordData.variants) {
          if (wordData.variants.some(v => v.toLowerCase().includes(query))) return true;
      }
      
      // Поиск по see_also
      if (wordData.see_also) {
          if (wordData.see_also.some(ref => ref.toLowerCase().includes(query))) return true;
      }
      
      return false;
  });
  
  renderDictionary(filtered);
}