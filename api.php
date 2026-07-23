<?php
/**
 * MISSION 100 — API Router
 * Every request hits this single endpoint: api.php?action=xxx
 * GET is used for reads, POST (JSON body) for writes.
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/includes/functions.php';

header('Content-Type: application/json; charset=utf-8');
$pdo = get_pdo();
ensure_targets_reset($pdo);

$action = $_GET['action'] ?? '';

try {
    switch ($action) {

        /* ============================================================
           READ: full application snapshot
        ============================================================ */
        case 'get_all': {
            $state = get_app_state($pdo);
            $profile = $pdo->query("SELECT * FROM profile WHERE id = 1")->fetch();
            $sessions = $pdo->query("SELECT id, subject, topic, hours, session_date AS date, notes,
                                      UNIX_TIMESTAMP(created_at) AS ts FROM sessions ORDER BY created_at DESC")->fetchAll();
            $targets = $pdo->query("SELECT id, text, done FROM targets ORDER BY sort_order, id")->fetchAll();
            $catQuantRows = $pdo->query("SELECT area, solved, accuracy FROM cat_quant")->fetchAll();
            $catQuant = [];
            foreach ($catQuantRows as $r) $catQuant[$r['area']] = ['solved' => (int)$r['solved'], 'accuracy' => (int)$r['accuracy']];
            $catOtherRows = $pdo->query("SELECT k, v FROM cat_other")->fetchAll();
            $catOther = [];
            foreach ($catOtherRows as $r) $catOther[$r['k']] = (int)$r['v'];
            $journal = $pdo->query("SELECT entry_date AS date, mood, reflection, mistakes, wins, tomorrow FROM journal ORDER BY entry_date DESC")->fetchAll();
            $unlocked = array_column($pdo->query("SELECT achievement_id FROM achievements_unlocked")->fetchAll(), 'achievement_id');
            $stats = compute_stats($pdo);
            $level = get_level((int)$state['xp']);

            respond([
                'appState' => [
                    'startDate' => $state['start_date'],
                    'xp'        => (int)$state['xp'],
                    'theme'     => $state['theme'],
                    'sound'     => (bool)$state['sound'],
                ],
                'profile'  => $profile,
                'sessions' => array_map(fn($s) => ['id'=>(int)$s['id'],'subject'=>$s['subject'],'topic'=>$s['topic'],
                    'hours'=>(float)$s['hours'],'date'=>$s['date'],'notes'=>$s['notes'],'ts'=>(int)$s['ts']*1000], $sessions),
                'targets'  => array_map(fn($t) => ['id'=>(int)$t['id'],'text'=>$t['text'],'done'=>(bool)$t['done']], $targets),
                'catQuant' => $catQuant,
                'catOther' => $catOther,
                'journal'  => $journal,
                'achievementsUnlocked' => $unlocked,
                'stats'    => $stats,
                'level'    => $level,
                'achievements' => ACHIEVEMENTS,
                'subjects' => SUBJECTS,
                'quantAreas' => QUANT_AREAS,
                'missionDays' => MISSION_DAYS,
                'missionHours' => MISSION_HOURS,
                'dailyGoal' => DAILY_GOAL,
            ]);
            break;
        }

        /* ============================================================
           SESSIONS
        ============================================================ */
        case 'add_session': {
            $b = json_input();
            $hours = (float)($b['hours'] ?? 0);
            if (empty($b['topic']) || empty($b['subject']) || empty($b['date']) || $hours <= 0) {
                respond(['error' => 'Missing required fields'], 400);
            }
            $stmt = $pdo->prepare("INSERT INTO sessions (subject, topic, hours, session_date, notes) VALUES (?,?,?,?,?)");
            $stmt->execute([$b['subject'], $b['topic'], $hours, $b['date'], $b['notes'] ?? '']);
            $newId = (int)$pdo->lastInsertId();
            add_xp($pdo, $hours * 10);
            $celebrated = check_daily_goal_celebration($pdo);
            apply_streak_bonus($pdo);
            $newAchievements = check_achievements($pdo);
            respond(['ok' => true, 'id' => $newId, 'celebrated' => $celebrated, 'newAchievements' => $newAchievements]);
            break;
        }

        case 'update_session': {
            $b = json_input();
            $id = (int)($b['id'] ?? 0);
            if (!$id) respond(['error' => 'Missing id'], 400);
            $stmt = $pdo->prepare("UPDATE sessions SET subject=?, topic=?, hours=?, session_date=?, notes=? WHERE id=?");
            $stmt->execute([$b['subject'], $b['topic'], (float)$b['hours'], $b['date'], $b['notes'] ?? '', $id]);
            check_achievements($pdo);
            respond(['ok' => true]);
            break;
        }

        case 'delete_session': {
            $b = json_input();
            $id = (int)($b['id'] ?? 0);
            $pdo->prepare("DELETE FROM sessions WHERE id = ?")->execute([$id]);
            respond(['ok' => true]);
            break;
        }

        /* ============================================================
           TARGETS
        ============================================================ */
        case 'toggle_target': {
            $b = json_input();
            $id = (int)($b['id'] ?? 0);
            $done = !empty($b['done']);
            $pdo->prepare("UPDATE targets SET done = ? WHERE id = ?")->execute([$done ? 1 : 0, $id]);
            add_xp($pdo, $done ? 5 : -5);
            $newAchievements = check_achievements($pdo);
            respond(['ok' => true, 'newAchievements' => $newAchievements]);
            break;
        }

        case 'add_target': {
            $b = json_input();
            $text = trim($b['text'] ?? '');
            if ($text === '') respond(['error' => 'Text required'], 400);
            $max = (int)($pdo->query("SELECT COALESCE(MAX(sort_order),0) AS m FROM targets")->fetch()['m']);
            $stmt = $pdo->prepare("INSERT INTO targets (text, sort_order) VALUES (?, ?)");
            $stmt->execute([$text, $max + 1]);
            respond(['ok' => true, 'id' => (int)$pdo->lastInsertId()]);
            break;
        }

        case 'delete_target': {
            $b = json_input();
            $pdo->prepare("DELETE FROM targets WHERE id = ?")->execute([(int)($b['id'] ?? 0)]);
            respond(['ok' => true]);
            break;
        }

        /* ============================================================
           CAT DASHBOARD
        ============================================================ */
        case 'save_cat_quant': {
            $b = json_input();
            $area = $b['area'] ?? '';
            if (!in_array($area, QUANT_AREAS, true)) respond(['error' => 'Invalid area'], 400);
            $stmt = $pdo->prepare("UPDATE cat_quant SET solved=?, accuracy=? WHERE area=?");
            $stmt->execute([(int)($b['solved'] ?? 0), (int)($b['accuracy'] ?? 0), $area]);
            respond(['ok' => true]);
            break;
        }

        case 'save_cat_other': {
            $b = json_input();
            $allowed = ['lrdi_sets','lrdi_accuracy','varc_articles','varc_reading_time','varc_vocab','varc_mocks'];
            $key = $b['key'] ?? '';
            if (!in_array($key, $allowed, true)) respond(['error' => 'Invalid key'], 400);
            $pdo->prepare("UPDATE cat_other SET v=? WHERE k=?")->execute([(int)($b['value'] ?? 0), $key]);
            respond(['ok' => true]);
            break;
        }

        /* ============================================================
           JOURNAL
        ============================================================ */
        case 'save_journal': {
            $b = json_input();
            $date = $b['date'] ?? today_str();
            $stmt = $pdo->prepare("INSERT INTO journal (entry_date, mood, reflection, mistakes, wins, tomorrow)
                                    VALUES (?,?,?,?,?,?)
                                    ON DUPLICATE KEY UPDATE mood=VALUES(mood), reflection=VALUES(reflection),
                                    mistakes=VALUES(mistakes), wins=VALUES(wins), tomorrow=VALUES(tomorrow)");
            $stmt->execute([$date, $b['mood'] ?? '', $b['reflection'] ?? '', $b['mistakes'] ?? '', $b['wins'] ?? '', $b['tomorrow'] ?? '']);
            respond(['ok' => true]);
            break;
        }

        /* ============================================================
           PROFILE / SETTINGS
        ============================================================ */
        case 'save_profile': {
            $b = json_input();
            $stmt = $pdo->prepare("UPDATE profile SET name=?, exam=?, goal=? WHERE id=1");
            $stmt->execute([$b['name'] ?? '', $b['exam'] ?? '', $b['goal'] ?? '']);
            respond(['ok' => true]);
            break;
        }

        case 'save_settings': {
            $b = json_input();
            if (isset($b['theme'])) {
                $pdo->prepare("UPDATE app_state SET theme=? WHERE id=1")->execute([$b['theme'] === 'light' ? 'light' : 'dark']);
            }
            if (isset($b['sound'])) {
                $pdo->prepare("UPDATE app_state SET sound=? WHERE id=1")->execute([$b['sound'] ? 1 : 0]);
            }
            respond(['ok' => true]);
            break;
        }

        /* ============================================================
           DATA MANAGEMENT
        ============================================================ */
        case 'export': {
            // Reuse get_all's payload for a full backup
            $_GET['action'] = 'get_all';
            require __FILE__;
            break;
        }

        case 'import': {
            $b = json_input();
            if (!isset($b['sessions']) || !is_array($b['sessions'])) respond(['error' => 'Invalid import file'], 400);

            $pdo->beginTransaction();
            $pdo->exec("DELETE FROM sessions");
            $pdo->exec("DELETE FROM targets");
            $pdo->exec("DELETE FROM journal");
            $pdo->exec("DELETE FROM achievements_unlocked");
            $pdo->exec("DELETE FROM daily_goal_celebrated");

            $insSession = $pdo->prepare("INSERT INTO sessions (subject, topic, hours, session_date, notes) VALUES (?,?,?,?,?)");
            foreach ($b['sessions'] as $s) {
                $insSession->execute([$s['subject'] ?? 'Others', $s['topic'] ?? '', (float)($s['hours'] ?? 0), $s['date'] ?? today_str(), $s['notes'] ?? '']);
            }
            $insTarget = $pdo->prepare("INSERT INTO targets (text, done, sort_order) VALUES (?,?,?)");
            foreach (($b['targets'] ?? []) as $i => $t) {
                $insTarget->execute([$t['text'] ?? '', !empty($t['done']) ? 1 : 0, $i]);
            }
            $insJournal = $pdo->prepare("INSERT INTO journal (entry_date, mood, reflection, mistakes, wins, tomorrow) VALUES (?,?,?,?,?,?)");
            foreach (($b['journal'] ?? []) as $j) {
                $insJournal->execute([$j['date'] ?? today_str(), $j['mood'] ?? '', $j['reflection'] ?? '', $j['mistakes'] ?? '', $j['wins'] ?? '', $j['tomorrow'] ?? '']);
            }
            if (isset($b['catQuant'])) {
                $upd = $pdo->prepare("UPDATE cat_quant SET solved=?, accuracy=? WHERE area=?");
                foreach ($b['catQuant'] as $area => $v) $upd->execute([(int)($v['solved'] ?? 0), (int)($v['accuracy'] ?? 0), $area]);
            }
            if (isset($b['catOther'])) {
                $upd = $pdo->prepare("UPDATE cat_other SET v=? WHERE k=?");
                foreach ($b['catOther'] as $k => $v) $upd->execute([(int)$v, $k]);
            }
            if (isset($b['profile'])) {
                $pdo->prepare("UPDATE profile SET name=?, exam=?, goal=? WHERE id=1")
                    ->execute([$b['profile']['name'] ?? '', $b['profile']['exam'] ?? '', $b['profile']['goal'] ?? '']);
            }
            if (isset($b['appState']['xp'])) {
                $pdo->prepare("UPDATE app_state SET xp=? WHERE id=1")->execute([(int)$b['appState']['xp']]);
            }
            if (isset($b['appState']['startDate'])) {
                $pdo->prepare("UPDATE app_state SET start_date=? WHERE id=1")->execute([$b['appState']['startDate']]);
            }
            $pdo->commit();
            respond(['ok' => true]);
            break;
        }

        case 'reset_all': {
            $pdo->exec("DELETE FROM sessions");
            $pdo->exec("DELETE FROM targets");
            $pdo->exec("DELETE FROM journal");
            $pdo->exec("DELETE FROM achievements_unlocked");
            $pdo->exec("DELETE FROM daily_goal_celebrated");
            $pdo->exec("UPDATE cat_quant SET solved=0, accuracy=0");
            $pdo->exec("UPDATE cat_other SET v=0");
            $pdo->exec("UPDATE profile SET name='', exam='', goal='' WHERE id=1");
            $pdo->prepare("UPDATE app_state SET xp=0, start_date=?, last_target_reset=?, last_streak_bonus_date=NULL WHERE id=1")
                ->execute([today_str(), today_str()]);
            $seed = ['Read 3 Articles','Solve 4 LRDI Sets','Solve 30 Quant Questions','Editorial Reading','Vocabulary','Mock Test','Revision'];
            $ins = $pdo->prepare("INSERT INTO targets (text, sort_order) VALUES (?, ?)");
            foreach ($seed as $i => $text) $ins->execute([$text, $i + 1]);
            respond(['ok' => true]);
            break;
        }

        default:
            respond(['error' => 'Unknown action: ' . $action], 404);
    }
} catch (Throwable $e) {
    respond(['error' => 'Server error', 'details' => $e->getMessage()], 500);
}
