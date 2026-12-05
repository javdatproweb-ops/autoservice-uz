#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const envPath = path.resolve(projectRoot, '.env');

function runCmd(cmd, inherit = false) {
  return execSync(cmd, {
    cwd: projectRoot,
    stdio: inherit ? 'inherit' : 'pipe',
    encoding: 'utf-8',
  });
}

function upsertEnvVar(key, value) {
  let content = fs.existsSync(envPath)
    ? fs.readFileSync(envPath, 'utf-8')
    : '';
  const escapedLine = `${key}=${value}`;
  const regex = new RegExp(`^${key}=.*$`, 'm');
  if (regex.test(content)) {
    content = content.replace(regex, escapedLine);
  } else {
    content = `${content.trimEnd()}\n${escapedLine}\n`;
  }
  fs.writeFileSync(envPath, content, 'utf-8');
}

async function main() {
  const neonExecutable =
    process.platform === 'win32'
      ? 'npx.cmd --yes neonctl'
      : 'npx --yes neonctl';
  const apiKeyFlag = process.env.NEON_API_KEY?.trim()
    ? ` --api-key "${process.env.NEON_API_KEY.trim()}"`
    : '';

  console.log('1. Проверка авторизации Neon CLI...');
  let projectsJson = '';
  try {
    projectsJson = runCmd(
      `${neonExecutable} projects list --output json${apiKeyFlag}`,
    );
  } catch {
    console.log(
      'Сессия Neon CLI не активна. Запускаем интерактивный вход `neonctl auth`...',
    );
    runCmd(`${neonExecutable} auth`, true);
    projectsJson = runCmd(
      `${neonExecutable} projects list --output json${apiKeyFlag}`,
    );
  }

  const parsed = JSON.parse(projectsJson);
  const projects = Array.isArray(parsed) ? parsed : (parsed.projects ?? []);
  let targetProject = projects.find((p) => p.name === 'autoservice-uz');

  if (!targetProject) {
    console.log(
      '2. Создаем облачный проект autoservice-uz в Neon через CLI...',
    );
    const createdRaw = runCmd(
      `${neonExecutable} projects create --name autoservice-uz --region-id aws-eu-central-1 --output json${apiKeyFlag}`,
    );
    const createdParsed = JSON.parse(createdRaw);
    targetProject = createdParsed.project ?? createdParsed;
  } else {
    console.log(`2. Найден существующий проект Neon: ${targetProject.id}`);
  }

  const projectId = targetProject.id;
  console.log(
    `3. Получаем строку подключения DATABASE_URL для проекта ${projectId}...`,
  );
  const connString = runCmd(
    `${neonExecutable} connection-string --project-id ${projectId}${apiKeyFlag}`,
  ).trim();

  if (!connString.startsWith('postgres')) {
    throw new Error(
      `Не удалось получить корректный DATABASE_URL: ${connString}`,
    );
  }

  upsertEnvVar('DATABASE_URL', connString);
  process.env.DATABASE_URL = connString;
  console.log('DATABASE_URL сохранен в .env.');

  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log('4. Применяем схему таблиц к облачной БД Neon (db:push)...');
  runCmd(`${npmCmd} run db:push`, true);

  console.log(
    '5. Заполняем таблицы стартовыми данными СТО в сумах (db:seed)...',
  );
  runCmd(`${npmCmd} run db:seed`, true);

  console.log('Готово! Облачная БД Neon полностью настроена через CLI.');
}

main().catch((err) => {
  console.error('Ошибка настройки Neon CLI:', err.message || err);
  process.exit(1);
});
