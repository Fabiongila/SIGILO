# Deploy do backend no Render

O Blueprint [render.yaml](../../render.yaml) configura o Django como **Web
Service** e cria um PostgreSQL na mesma região (`Frankfurt`). O endpoint
`GET /api/health/` responde `200` quando a API e a base de dados estão
disponíveis e `503` quando a base não responde. O Render usa esse caminho para
verificar a instância.

## Deploy pelo Blueprint

1. Enviar o repositório para um provedor Git ligado ao Render.
2. No Render, criar uma instância **Blueprint** e seleccionar o repositório.
3. Rever os recursos `sivab-sigilo-api` e `sivab-sigilo-db` e aplicar.
4. Acompanhar o build e o primeiro deploy nos logs do serviço.
5. Abrir `https://<domínio-do-serviço>/api/health/` e confirmar a resposta
   `{ "status": "ok", "database": "ok" }`.

O build instala `requirements/production.txt` e recolhe os estáticos. O
comando de arranque aplica as migrações antes de iniciar Gunicorn. O Render
define `PORT`; Gunicorn escuta em `0.0.0.0:$PORT`.

## Variáveis de ambiente

O Blueprint gera `DJANGO_SECRET_KEY`, liga `DATABASE_URL` ao PostgreSQL e
define `DJANGO_SETTINGS_MODULE=config.settings.production`. O hostname
`RENDER_EXTERNAL_HOSTNAME` é incluído automaticamente nos hosts permitidos.
Defina `DJANGO_ALLOWED_HOSTS` no painel do Render se usar um domínio próprio.
Não guardar valores secretos no repositório.

## Limitação do plano gratuito

O Blueprint usa recursos gratuitos para facilitar a demonstração académica.
O PostgreSQL gratuito do Render expira 30 dias depois da criação e não oferece
backups. Antes de guardar dados que precisem de retenção, actualizar a base de
dados para um plano pago e configurar backups. O plano gratuito não deve ser
usado para uma eleição real.

## Criar o primeiro administrador

Depois do primeiro deploy, abrir o Shell do serviço e executar:

```sh
python manage.py createsuperuser
```

Este comando é executado no contexto do serviço e utiliza a `DATABASE_URL`
configurada pelo Render.
