import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import styles from '../../styles/today.module.css';

type Task = {
  id: string;
  type: string;
  application_id: string;
  due_at: string;
  status: string;
  title?: string;
};

function SkeletonCard({ index = 0 }: { index?: number }) {
  return (
    <div className={styles.taskCard} style={{ animationDelay: `${index * 0.08}s` }} aria-hidden>
      <div className={styles.taskTypeBadge + ' ' + styles.skeleton} />
      <div className={styles.taskInfo}>
        <div className={styles.taskInfoItem}>
          <div className={styles.skeletonLine} style={{ width: '65%' }} />
        </div>
        <div className={styles.taskInfoItem}>
          <div className={styles.skeletonLine} style={{ width: '35%' }} />
        </div>
        <div className={styles.taskDue}>
          <div className={styles.skeletonLine} style={{ width: '40%' }} />
        </div>
      </div>
      <div className={styles.taskActions}>
        <div className={styles.skeletonBtn} />
      </div>
    </div>
  );
}

export default function TodayPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    fetchTasks();
    // poll every 60s for freshness (subtle live feeling)
    const id = setInterval(fetchTasks, 60 * 1000);
    return () => clearInterval(id);
  }, []);

  async function fetchTasks() {
    setLoading(true);
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);

    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .neq('status', 'completed')
      .gte('due_at', start.toISOString())
      .lt('due_at', end.toISOString())
      .order('due_at', { ascending: true });

    if (error) {
      console.error(error);
      setTasks([]);
    } else {
      setTasks(data as Task[]);
    }
    setLoading(false);
  }

  async function markComplete(taskId: string) {
    setRemovingId(taskId);
    const { error } = await supabase.from('tasks').update({ status: 'completed' }).eq('id', taskId);
    if (error) {
      console.error(error);
      setRemovingId(null);
    } else {
      setTimeout(() => {
        setTasks((ts) => ts.filter((t) => t.id !== taskId));
        setRemovingId(null);
      }, 420);
    }
  }

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = { call: 'call', email: 'email', review: 'review' };
    return colors[type] || 'call';
  };

  const getTaskDescription = (task: Task) => {
    if (task.title) return task.title;
    const descriptions: Record<string, string> = {
      call: 'Follow-up Call',
      email: 'Send Documents',
      review: 'Review Application'
    };
    return descriptions[task.type] || 'Complete Task';
  };

  const getTaskIcon = (type: string) => {
    const icons: Record<string, string> = {
      call: '📞',
      email: '✉️',
      review: '📋'
    };
    return icons[type] || '📋';
  };

  const formatDueTime = (dueAt: string) => {
    const date = new Date(dueAt);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  return (
    <div className={styles.todayContainer}>
      <div className={styles.todayHeader}>
        <h1>Today's Tasks</h1>
        <p>Focus on what matters — one task at a time</p>
      </div>

      <div className={styles.todayContent}>
        {loading ? (
          <div>
            {[0, 1, 2].map((i) => (
              <SkeletonCard key={i} index={i} />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyStateIcon} aria-hidden>
              🎉
            </div>
            <p className={styles.emptyStateText}>No tasks for today — go grab a coffee ☕</p>
          </div>
        ) : (
          <ul className={styles.taskList}>
            {tasks.map((task, idx) => (
              <li
                key={task.id}
                className={`${styles.taskCard} ${removingId === task.id ? styles.removing : ''}`}
                style={{ animationDelay: `${idx * 0.08}s` }}
              >
                <div className={`${styles.taskTypeBadge} ${styles[getTypeColor(task.type)]}`}>
                  <span className={styles.badgeIcon}>{getTaskIcon(task.type)}</span>
                  <span>{task.type.toUpperCase()}</span>
                </div>
                <div className={styles.taskInfo}>
                  <div className={styles.taskInfoItem}>
                    <div className={styles.taskInfoLabel}>TASK</div>
                    <div className={styles.taskInfoValue}>{getTaskDescription(task)}</div>
                  </div>
                  <div className={styles.taskInfoItem}>
                    <div className={styles.taskInfoLabel}>APPLICATION</div>
                    <div className={styles.taskInfoValue}>{task.application_id}</div>
                  </div>
                  <div className={styles.taskDue}>
                    <span className={styles.dueIcon}>⏰</span>
                    <span>Due at {formatDueTime(task.due_at)}</span>
                  </div>
                </div>
                <div className={styles.taskActions}>
                  <button
                    className={styles.btnComplete}
                    onClick={() => markComplete(task.id)}
                    disabled={removingId === task.id}
                    aria-label={`Mark task ${task.id} complete`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') markComplete(task.id);
                    }}
                  >
                    <span className={styles.checkIcon}>✓</span>
                    <span>{removingId === task.id ? 'Completing...' : 'MARK COMPLETE'}</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
