# Boccantina Inventory System - Deployment Guide

This guide describes how to build, install, and host the Boccantina Stock & Restock Operations web application on a public web server under a customized public domain name.

---

## Part 1: Compiling the Build Artifacts

Since this is a client-side Single Page Application (SPA) powered by React 18, Vite, and Tailwind CSS, it compiles into highly compressed, static `.js`, `.css`, and `.html` assets. These can be served from **any** modern static web server.

To generate the code bundle:

1. **Install Node.js & NPM** on your hosting machine.
2. In the project root directory, fetch dependencies:
   ```bash
   npm install
   ```
3. Run the production build command:
   ```bash
   npm run build
   ```
4. This compiles all code and places the results in the `/dist` directory. This is the directory you will upload to your public server.

---

## Part 2: Hosting on a Public Domain

Several options exist for deploying and linking the `/dist` folder to your public domain (e.g., `inventory.boccantina.com`).

### Option A: Using Nginx (Recommended for Self-Managed VPS / Linux Servers)

If you own a Linux cloud instance (AWS EC2, DigitalOcean, Linode):

1. **Install Nginx**:
   ```bash
   sudo apt update
   sudo apt install nginx
   ```
2. **Upload Folder**: Transfer your `/dist` directory to your server (e.g. at `/var/www/boccantina`).
3. **Configure Nginx Site**: Create `/etc/nginx/sites-available/boccantina` with this configuration (replace `your-domain.com` with your real web address):
   ```nginx
   server {
       listen 80;
       server_name your-domain.com www.your-domain.com;

       root /var/www/boccantina;
       index index.html;

       # Route all URLs to index.html for correct SPA routing
       location / {
           try_files $uri $uri/ /index.html;
       }

       # Optimize browser cache specs for icons / media asset speeds
       location ~* \.(?:ico|css|js|gif|jpe?g|png)$ {
           expires max;
           add_header Cache-Control "public, must-revalidate, proxy-revalidate";
       }
   }
   ```
4. **Enable & Reload**:
   ```bash
   sudo ln -s /etc/nginx/sites-available/boccantina /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```
5. **Secure with Let's Encrypt SSL (HTTPS)**:
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com -d www.your-domain.com
   ```

---

### Option B: Cloud Containers via Docker (Cloud Run, AWS ECS, VPS)

To wrap the app in an immutable container:

1. Create a `Dockerfile` in the root:
   ```dockerfile
   # Build environment
   FROM node:20-alpine as build
   WORKDIR /app
   COPY package.json package-lock.json ./
   RUN npm install
   COPY . .
   RUN npm run build

   # Production server environment
   FROM nginx:alpine
   COPY --from=build /app/dist /usr/share/nginx/html
   # Custom Nginx config that redirect fallback paths for React Router
   COPY nginx.conf /etc/nginx/conf.d/default.conf
   EXPOSE 80
   CMD ["nginx", "-g", "daemon off;"]
   ```
2. Run standard instructions to build and run:
   ```bash
   docker build -t boccantina-inventory .
   docker run -d -p 80:80 boccantina-inventory
   ```

---

## Part 3: Secondary Database Cloud-Synchronization (Firebase)

The application features full local-storage fallback so staff never lose counts during connectivity drops. Under production hosting, you can upgrade this synchronization seamlessly to live Google Firestore:

1. Run the system Firebase tool:
   ```bash
   set_up_firebase
   ```
2. This creates `firebase-applet-config.json` containing live configurations.
3. The React app is pre-built to check and integrate this cloud backup.
