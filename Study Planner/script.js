document.addEventListener('DOMContentLoaded', () => {
    const subjectsInput = document.getElementById('subjects');
    const priorityContainer = document.getElementById('priority-container');
    const priorityList = document.getElementById('priority-list');
    const form = document.getElementById('study-form');
    const resultsSection = document.getElementById('results-section');
    const scheduleGrid = document.getElementById('schedule-grid');

    let currentSubjects = [];

    // Dynamic priority inputs
    subjectsInput.addEventListener('input', () => {
        const value = subjectsInput.value.trim();
        if (!value) {
            priorityContainer.classList.add('hidden');
            return;
        }

        const subjects = value.split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0);
        
        if (subjects.length > 0) {
            updatePriorityList(subjects);
            priorityContainer.classList.remove('hidden');
        } else {
            priorityContainer.classList.add('hidden');
        }
    });

    function updatePriorityList(subjects) {
        // Only update if list changed to preserve user selections
        const currentNames = currentSubjects.map(s => s.name);
        const newNames = subjects;

        if (JSON.stringify(currentNames) === JSON.stringify(newNames)) return;

        priorityList.innerHTML = '';
        currentSubjects = subjects.map(name => {
            const item = document.createElement('div');
            item.className = 'priority-item';
            item.innerHTML = `
                <span>${name}</span>
                <select data-subject="${name}">
                    <option value="1">Easy (1x)</option>
                    <option value="2" selected>Medium (2x)</option>
                    <option value="3">Hard (3x)</option>
                </select>
            `;
            priorityList.appendChild(item);
            return { name, priority: 2 };
        });
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const days = parseInt(document.getElementById('days').value);
        const hoursPerDay = parseInt(document.getElementById('hours').value);
        
        if (currentSubjects.length === 0) {
            alert('Please add at least one subject.');
            return;
        }

        // Get updated priorities
        const subjectsWithPriority = currentSubjects.map(s => {
            const select = document.querySelector(`select[data-subject="${s.name}"]`);
            return {
                name: s.name,
                weight: parseInt(select.value)
            };
        });

        generateSmartSchedule(subjectsWithPriority, days, hoursPerDay);
    });

    function generateSmartSchedule(subjects, totalDays, hoursPerDay) {
        const totalHoursAvailable = totalDays * hoursPerDay;
        const totalWeight = subjects.reduce((sum, s) => sum + s.weight, 0);

        // 1. Calculate total hours for each subject
        let subjectPool = subjects.map(s => {
            const targetHours = (s.weight / totalWeight) * totalHoursAvailable;
            return {
                ...s,
                remainingHours: targetHours,
                allocatedTotal: targetHours
            };
        });

        // 2. Distribute into days
        const dailySchedule = [];
        let subjectIndex = 0;

        for (let day = 1; day <= totalDays; day++) {
            let hoursRemainingToday = hoursPerDay;
            const dayTasks = [];

            // Attempt to pick 1-2 subjects per day for variety
            // We rotate starting subject to ensure even coverage
            let attempts = 0;
            while (hoursRemainingToday > 0 && attempts < subjects.length * 2) {
                const sub = subjectPool[subjectIndex % subjectPool.length];
                
                if (sub.remainingHours > 0) {
                    // Max session is 3 hours or half the day, min is 1
                    const maxSession = Math.min(hoursRemainingToday, 3);
                    const sessionHours = Math.max(1, Math.min(sub.remainingHours, maxSession));
                    
                    if (sessionHours > 0) {
                        dayTasks.push({
                            name: sub.name,
                            hours: parseFloat(sessionHours.toFixed(1)),
                            weight: sub.weight
                        });
                        sub.remainingHours -= sessionHours;
                        hoursRemainingToday -= sessionHours;
                    }
                }
                
                subjectIndex++;
                attempts++;
            }

            dailySchedule.push({
                day,
                tasks: dayTasks,
                total: hoursPerDay - hoursRemainingToday
            });
        }

        renderResults(dailySchedule, totalHoursAvailable, subjects.length, hoursPerDay);
    }

    function renderResults(schedule, totalHours, count, avg) {
        resultsSection.classList.remove('hidden');
        scheduleGrid.innerHTML = '';

        document.getElementById('total-hours').textContent = totalHours;
        document.getElementById('subject-count').textContent = count;
        document.getElementById('avg-hours').textContent = avg + 'h';

        schedule.forEach((day, index) => {
            const card = document.createElement('div');
            card.className = 'day-card';
            card.style.animationDelay = `${index * 0.05}s`;

            const tasksHtml = day.tasks.map(t => `
                <div class="task-item">
                    <div class="task-info">
                        <span class="subject-name">${t.name}</span>
                        <span class="subject-priority">${getPriorityLabel(t.weight)}</span>
                    </div>
                    <span class="task-hours">${t.hours}h</span>
                </div>
            `).join('');

            card.innerHTML = `
                <div class="day-header">
                    <span class="day-title">Day ${day.day}</span>
                    <span class="day-total">${day.total.toFixed(1)}h total</span>
                </div>
                <div class="task-list">
                    ${tasksHtml || '<p style="color:var(--text-muted);font-size:0.8rem;">Rest Day or Catch up</p>'}
                </div>
            `;
            scheduleGrid.appendChild(card);
        });

        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    function getPriorityLabel(w) {
        if (w === 1) return 'Easy';
        if (w === 2) return 'Medium';
        return 'Hard';
    }
});
