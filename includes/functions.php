<?php
/**
 * MISSION 100 — Shared constants & helper functions
 */

const MISSION_DAYS  = 100;
const MISSION_HOURS = 1000;
const DAILY_GOAL    = 10;

const SUBJECTS = ['Quant', 'LRDI', 'VARC', 'Programming', 'Aptitude', 'Interview Prep', 'Others'];
const QUANT_AREAS = ['Arithmetic', 'Algebra', 'Geometry', 'Number System', 'Modern Math'];

const LEVELS = [
    ['name' => 'Bronze',  'rank' => 'Cadet',    'min' => 0,    'badge' => 'B'],
    ['name' => 'Silver',  'rank' => 'Aspirant', 'min' => 100,  'badge' => 'S'],
    ['name' => 'Gold',    'rank' => 'Achiever', 'min' => 300,  'badge' => 'G'],
    ['name' => 'Diamond', 'rank' => 'Elite',    'min' => 700,  'badge' => 'D'],
    ['name' => 'Legend',  'rank' => 'Legend',   'min' => 1500, 'badge' => 'L'],
];

const ACHIEVEMENTS = [
    ['id' => 'first_hour', 'name' => 'First Hour',      'icon' => '🕐', 'desc' => 'Log your first hour of study', 'type' => 'hours',  'value' => 1],
    ['id' => 'h10',        'name' => '10 Hours',        'icon' => '⭐', 'desc' => 'Reach 10 total hours',         'type' => 'hours',  'value' => 10],
    ['id' => 'h25',        'name' => '25 Hours',        'icon' => '🌟', 'desc' => 'Reach 25 total hours',         'type' => 'hours',  'value' => 25],
    ['id' => 'h50',        'name' => '50 Hours',        'icon' => '🔥', 'desc' => 'Reach 50 total hours',         'type' => 'hours',  'value' => 50],
    ['id' => 'h100',       'name' => '100 Hours',       'icon' => '💯', 'desc' => 'Reach 100 total hours',        'type' => 'hours',  'value' => 100],
    ['id' => 'h250',       'name' => '250 Hours',       'icon' => '🚀', 'desc' => 'Reach 250 total hours',        'type' => 'hours',  'value' => 250],
    ['id' => 'h500',       'name' => '500 Hours',       'icon' => '🏆', 'desc' => 'Reach 500 total hours',        'type' => 'hours',  'value' => 500],
    ['id' => 'h1000',      'name' => '1000 Hours',      'icon' => '👑', 'desc' => 'Complete the mission!',        'type' => 'hours',  'value' => 1000],
    ['id' => 's7',         'name' => '7 Day Streak',    'icon' => '🔥', 'desc' => 'Study 7 days in a row',        'type' => 'streak', 'value' => 7],
    ['id' => 's30',        'name' => '30 Day Streak',   'icon' => '⚡', 'desc' => 'Study 30 days in a row',       'type' => 'streak', 'value' => 30],
    ['id' => 's100',       'name' => '100 Day Streak',  'icon' => '🛸', 'desc' => 'Study 100 days in a row',      'type' => 'streak', 'value' => 100],
];

function today_str(): string {
    return date('Y-m-d');
}

function add_days(string $dateStr, int $n): string {
    $d = new DateTime($dateStr);
    $d->modify(($n >= 0 ? '+' : '') . $n . ' days');
    return $d->format('Y-m-d');
}

function days_between(string $a, string $b): int {
    $d1 = new DateTime($a);
    $d2 = new DateTime($b);
    return (int)$d1->diff($d2)->format('%r%a');
}

/* ---------------- Derived stats ---------------- */

function hours_on_date(PDO $pdo, string $date): float {
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(hours),0) AS h FROM sessions WHERE session_date = ?");
    $stmt->execute([$date]);
    return (float)$stmt->fetch()['h'];
}

function total_hours(PDO $pdo): float {
    $stmt = $pdo->query("SELECT COALESCE(SUM(hours),0) AS h FROM sessions");
    return (float)$stmt->fetch()['h'];
}

function hours_for_subject(PDO $pdo, string $subject): float {
    $stmt = $pdo->prepare("SELECT COALESCE(SUM(hours),0) AS h FROM sessions WHERE subject = ?");
    $stmt->execute([$subject]);
    return (float)$stmt->fetch()['h'];
}

function calc_streak(PDO $pdo): int {
    $stmt = $pdo->query("SELECT DISTINCT session_date FROM sessions WHERE hours > 0");
    $days = array_flip(array_column($stmt->fetchAll(), 'session_date'));
    $streak = 0;
    $cursor = new DateTime(today_str());
    if (!isset($days[$cursor->format('Y-m-d')])) {
        $cursor->modify('-1 day');
    }
    while (isset($days[$cursor->format('Y-m-d')])) {
        $streak++;
        $cursor->modify('-1 day');
    }
    return $streak;
}

function current_day_number(PDO $pdo): int {
    $startDate = get_app_state($pdo)['start_date'];
    $diff = days_between($startDate, today_str());
    return min(MISSION_DAYS, max(1, $diff + 1));
}

function get_level(int $xp): array {
    $current = LEVELS[0];
    foreach (LEVELS as $lvl) {
        if ($xp >= $lvl['min']) $current = $lvl;
    }
    return $current;
}

function compute_stats(PDO $pdo): array {
    return [
        'totalHours' => total_hours($pdo),
        'todayHours' => hours_on_date($pdo, today_str()),
        'streak'     => calc_streak($pdo),
        'dayNumber'  => current_day_number($pdo),
    ];
}

/* ---------------- App state ---------------- */

function get_app_state(PDO $pdo): array {
    $stmt = $pdo->query("SELECT * FROM app_state WHERE id = 1");
    $row = $stmt->fetch();
    if (!$row) {
        $pdo->prepare("INSERT INTO app_state (id, start_date, last_target_reset) VALUES (1, ?, ?)")
            ->execute([today_str(), today_str()]);
        $stmt = $pdo->query("SELECT * FROM app_state WHERE id = 1");
        $row = $stmt->fetch();
    }
    return $row;
}

function add_xp(PDO $pdo, float $amount): void {
    $amount = (int)round($amount);
    $pdo->prepare("UPDATE app_state SET xp = GREATEST(0, xp + ?) WHERE id = 1")->execute([$amount]);
}

function ensure_targets_reset(PDO $pdo): void {
    $state = get_app_state($pdo);
    if ($state['last_target_reset'] !== today_str()) {
        $pdo->exec("UPDATE targets SET done = 0");
        $pdo->prepare("UPDATE app_state SET last_target_reset = ? WHERE id = 1")->execute([today_str()]);
    }
}

function apply_streak_bonus(PDO $pdo): void {
    $stats = compute_stats($pdo);
    $state = get_app_state($pdo);
    if ($stats['streak'] > 0 && $state['last_streak_bonus_date'] !== today_str() && $stats['todayHours'] > 0) {
        add_xp($pdo, min($stats['streak'] * 2, 60));
        $pdo->prepare("UPDATE app_state SET last_streak_bonus_date = ? WHERE id = 1")->execute([today_str()]);
    }
}

function check_achievements(PDO $pdo): array {
    $stats = compute_stats($pdo);
    $stmt = $pdo->query("SELECT achievement_id FROM achievements_unlocked");
    $unlocked = array_column($stmt->fetchAll(), 'achievement_id');
    $newly = [];
    foreach (ACHIEVEMENTS as $a) {
        if (in_array($a['id'], $unlocked, true)) continue;
        $hit = $a['type'] === 'hours' ? $stats['totalHours'] >= $a['value'] : $stats['streak'] >= $a['value'];
        if ($hit) {
            $pdo->prepare("INSERT IGNORE INTO achievements_unlocked (achievement_id) VALUES (?)")->execute([$a['id']]);
            add_xp($pdo, 50);
            $newly[] = $a;
        }
    }
    return $newly;
}

function check_daily_goal_celebration(PDO $pdo): bool {
    $t = today_str();
    if (hours_on_date($pdo, $t) >= DAILY_GOAL) {
        $stmt = $pdo->prepare("SELECT 1 FROM daily_goal_celebrated WHERE celebrate_date = ?");
        $stmt->execute([$t]);
        if (!$stmt->fetch()) {
            $pdo->prepare("INSERT IGNORE INTO daily_goal_celebrated (celebrate_date) VALUES (?)")->execute([$t]);
            return true;
        }
    }
    return false;
}

function json_input(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function respond(array $payload, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload);
    exit;
}
