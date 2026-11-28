import { useState, useEffect } from 'react';
import { Calendar, Mail, Phone, FileText, CheckCircle, Send, Clock, Target, TrendingUp, AlertCircle, Archive } from 'lucide-react';
import { useClientHistory } from '../../utils/useEventSystem';
import { taskSyncService } from '../../services/taskSyncService';
import { hubCommunicationAPI } from '../../services/hubCommunicationAPI';
import { getArbitrageArchive, type ArbitrageArchiveEntry } from '../../services/arbitrageArchiveService';
import { MailDetailPanel } from '../communications/MailDetailPanel';
import type { HistoryEvent } from '../../utils/eventEmitter';
import type { Task } from '../client-detail/types';
import type { HubMail } from '../../types/mail';

interface HistoriqueTabProps {
  clientId: string;
}

interface CombinedEvent extends HistoryEvent {
  isTask?: boolean;
  task?: Task;
  link?: string;
}

export function HistoriqueTab({ clientId }: HistoriqueTabProps) {
  const [completedTasks, setCompletedTasks] = useState<Task[]>([]);
  const [completedMails, setCompletedMails] = useState<HubMail[]>([]);
  const [selectedMail, setSelectedMail] = useState<HubMail | null>(null);
  const [arbitrageArchive, setArbitrageArchive] = useState<ArbitrageArchiveEntry[]>([]);

  const loadCompletedMails = async () => {
    try {
      const mails = await hubCommunicationAPI.getMailsByClient(clientId);
      setCompletedMails(mails);
    } catch (error) {
      console.error('❌ Erreur chargement mails traités:', error);
    }
  };

  // 🔥 Utiliser les événements réels du système
  const events = useClientHistory(clientId);

  // Charger les tâches complétées
  useEffect(() => {
    const loadCompletedTasks = async () => {
      try {
        const tasks = await taskSyncService.getCompletedTasks(clientId);
        setCompletedTasks(tasks);
      } catch (error) {
        console.error('❌ Erreur chargement tâches complétées:', error);
      }
    };
    loadCompletedTasks();
  }, [clientId]);

  // Mails du Hub Communication marqués "Terminée" pour ce client - ils ne
  // s'affichent plus dans l'onglet "Interne" du Hub, mais se rangent ici.
  useEffect(() => {
    loadCompletedMails();
  }, [clientId]);

  useEffect(() => {
    getArbitrageArchive(clientId)
      .then(setArbitrageArchive)
      .catch((error) => console.error('❌ Erreur chargement historique arbitrage:', error));
  }, [clientId]);

  // Combiner les événements et les tâches complétées
  const combinedEvents: CombinedEvent[] = [
    ...events,
    ...completedTasks.map(task => ({
      id: `task_${task.id}`,
      clientId,
      date: task.completedAt || task.deadline || new Date().toISOString(),
      type: 'task_completed' as const,
      description: `Tâche complétée: ${task.title || task.stage || 'N/A'}`,
      isTask: true,
      task,
    })),
  ];

  // Trier par date décroissante (plus récent en premier)
  const sortedEvents = [...combinedEvents].sort((a, b) =>
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const getEventIcon = (type: HistoryEvent['type']) => {
    switch (type) {
      case 'meeting_created':
      case 'meeting_updated':
        return { Icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-100' };
      case 'email_sent':
        return { Icon: Mail, color: 'text-purple-600', bg: 'bg-purple-100' };
      case 'call_made':
        return { Icon: Phone, color: 'text-green-600', bg: 'bg-green-100' };
      case 'recommendation_created':
      case 'recommendation_updated':
        return { Icon: FileText, color: 'text-orange-600', bg: 'bg-orange-100' };
      case 'recommendation_validated':
        return { Icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' };
      case 'document_uploaded':
        return { Icon: Send, color: 'text-indigo-600', bg: 'bg-indigo-100' };
      case 'task_created':
      case 'task_updated':
        return { Icon: Clock, color: 'text-orange-600', bg: 'bg-orange-100' };
      case 'task_completed':
        return { Icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' };
      case 'objective_created':
        return { Icon: Target, color: 'text-blue-600', bg: 'bg-blue-100' };
      case 'objective_completed':
        return { Icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' };
      case 'client_status_changed':
        return { Icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-100' };
      case 'workflow_step_completed':
        return { Icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' };
      default:
        return { Icon: Clock, color: 'text-gray-600', bg: 'bg-gray-100' };
    }
  };

  const getEventTypeLabel = (type: HistoryEvent['type']): string => {
    const labels: Partial<Record<HistoryEvent['type'], string>> = {
      meeting_created: 'Rendez-vous planifié',
      meeting_updated: 'Rendez-vous modifié',
      email_sent: 'Email',
      call_made: 'Appel téléphonique',
      document_uploaded: 'Document',
      recommendation_created: 'Recommandation créée',
      recommendation_updated: 'Recommandation',
      recommendation_validated: 'Validation',
      task_created: 'Tâche créée',
      task_completed: 'Tâche complétée',
      task_updated: 'Tâche modifiée',
      objective_created: 'Objectif créé',
      objective_completed: 'Objectif atteint',
      client_status_changed: 'Changement statut',
      workflow_step_completed: 'Étape validée',
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Clock className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-semibold text-gray-900">Historique relation client</h2>
        </div>
        <p className="text-sm text-gray-500">{sortedEvents.length} événement(s)</p>
      </div>

      {/* Mails traités - un mail du Hub Communication associé à ce client
          arrive ici une fois passé au statut "Terminée", plutôt que de
          rester dans l'onglet "Interne" du Hub. */}
      {completedMails.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Mail className="w-5 h-5 text-purple-600" />
            Mails traités ({completedMails.length})
          </h3>
          <div className="space-y-2">
            {completedMails.map((mail) => (
              <div
                key={mail.id}
                onClick={() => setSelectedMail(mail)}
                className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-gray-900 text-sm truncate">{mail.subject || '(Sans sujet)'}</p>
                  <span className="text-xs text-gray-500 shrink-0">
                    {new Date(mail.sentAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {mail.direction === 'received' ? `De : ${mail.fromName || mail.from}` : `À : ${mail.to.join(', ')}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Arbitrages archivés - un instantané à chaque fois qu'un cycle
          d'arbitrage (Suivi CSP > Arbitrage) est clos et réinitialisé
          pour l'exercice suivant depuis l'onglet Tâches. */}
      {arbitrageArchive.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Archive className="w-5 h-5 text-orange-600" />
            Arbitrages archivés ({arbitrageArchive.length})
          </h3>
          <div className="space-y-2">
            {arbitrageArchive.map((entry) => {
              const validated = entry.tasks.filter((t: any) => t.completed || t.status === 'na').length;
              const [y, m, d] = (entry.closureDate || '').split('-');
              const closureLabel = d && m && y ? `${d}/${m}/${y}` : 'non renseignée';
              return (
                <div key={entry.id} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium text-gray-900 text-sm">Clôture d'exercice : {closureLabel}</p>
                    <span className="text-xs text-gray-500 shrink-0">
                      Archivé le {new Date(entry.archivedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    💰 Besoin de trésorerie : {entry.treasuryNeed ? `${entry.treasuryNeed.toLocaleString('fr-FR')} €` : 'non renseigné'}
                    {' · '}
                    {validated}/{entry.tasks.length} tâches validées
                  </p>
                  {entry.structureType && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      Structure : {entry.structureType}
                      {entry.structureType?.includes('SHP') && (
                        <>
                          {' · '}Golden share holding : {entry.goldenShareHolding || '—'}
                          {' · '}Golden share docteur : {entry.goldenShareDocteur || '—'}
                        </>
                      )}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-0.5">
                    Créances de restitution : {entry.creancesRestitution ? `${entry.creancesRestitution.toLocaleString('fr-FR')} €` : '—'}
                    {' · '}Résultat de l'année : {entry.resultatAnnee ? `${entry.resultatAnnee.toLocaleString('fr-FR')} €` : '—'}
                    {' · '}Capital social et réserves : {entry.capitalSocialReserves ? `${entry.capitalSocialReserves.toLocaleString('fr-FR')} €` : '—'}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    CCA docteur : {entry.ccaDocteur ? `${entry.ccaDocteur.toLocaleString('fr-FR')} €` : '—'}
                    {' · '}Disponibilités : {entry.disponibilites ? `${entry.disponibilites.toLocaleString('fr-FR')} €` : '—'}
                  </p>
                  {entry.noteSynthese && (
                    <p className="text-xs text-gray-600 mt-2 bg-gray-50 rounded p-2 whitespace-pre-wrap">{entry.noteSynthese}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {sortedEvents.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
          <Clock className="w-16 h-16 mx-auto mb-4 text-gray-400 opacity-50" />
          <p className="text-gray-500 text-lg">Aucun événement enregistré</p>
          <p className="text-gray-400 text-sm mt-2">
            L'historique des interactions sera affiché ici
          </p>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          {/* Timeline */}
          <div className="relative">
            {/* Ligne verticale */}
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200"></div>

            {/* Événements */}
            <div className="space-y-6">
              {sortedEvents.map((event, index) => {
                const { Icon, color, bg } = getEventIcon(event.type);
                
                return (
                  <div key={event.id} className="relative flex gap-4">
                    {/* Icône */}
                    <div className={`relative z-10 flex-shrink-0 w-12 h-12 rounded-full ${bg} flex items-center justify-center`}>
                      <Icon className={`w-6 h-6 ${color}`} />
                    </div>

                    {/* Contenu */}
                    <div className="flex-1 pb-6">
                      <div className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors cursor-pointer">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-gray-900">{getEventTypeLabel(event.type)}</h3>
                          <span className="text-sm text-gray-500">
                            {new Date(event.date).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{event.description}</p>
                        {event.link && (
                          <button className="mt-2 text-sm text-blue-600 hover:underline">
                            Voir les détails →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {selectedMail && (
        <MailDetailPanel
          mail={selectedMail}
          onClose={() => setSelectedMail(null)}
          onUpdate={async (updated) => {
            await loadCompletedMails();
            setSelectedMail(updated);
          }}
        />
      )}
    </div>
  );
}
