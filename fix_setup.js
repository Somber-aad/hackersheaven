const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const workspace = 'C:/Users/Anish/Downloads/HackersHeaven';

// 1. Fix Server
console.log('Fixing server...');
const serverPkgPath = path.join(workspace, 'server', 'package.json');
if (fs.existsSync(serverPkgPath)) {
    fs.writeFileSync(serverPkgPath, '{}');
}
try {
    execSync('npm init -y', { cwd: path.join(workspace, 'server'), stdio: 'inherit' });
    execSync('npm install express mongoose socket.io cors dotenv bcryptjs jsonwebtoken multer cloudinary multer-storage-cloudinary groq-sdk express-rate-limit helmet morgan', { cwd: path.join(workspace, 'server'), stdio: 'inherit' });
    execSync('npm install -D nodemon', { cwd: path.join(workspace, 'server'), stdio: 'inherit' });
} catch (e) {
    console.error('Server npm install failed:', e.message);
}

// 2. Fix Client
console.log('Fixing client...');
const clientOld = path.join(workspace, 'client_old');
const clientNew = path.join(workspace, 'client');

if (fs.existsSync(clientNew)) {
    try {
        fs.renameSync(clientNew, clientOld);
    } catch(e) {
        console.error("Could not rename client to client_old", e);
    }
}

try {
    // Scaffold Next.js fresh
    execSync('npx -y create-next-app@latest client --typescript --tailwind --eslint --app --src-dir no --import-alias "@/*" --use-npm', { cwd: workspace, stdio: 'inherit' });
    
    // Restore .env.local
    if (fs.existsSync(path.join(clientOld, '.env.local'))) {
        fs.copyFileSync(path.join(clientOld, '.env.local'), path.join(clientNew, '.env.local'));
    }
    
    // Run all requested npm installs on the client
    const deps = [
        '@radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-avatar @radix-ui/react-tooltip @radix-ui/react-separator class-variance-authority clsx tailwind-merge lucide-react',
        'zustand',
        'framer-motion',
        'socket.io-client',
        'next-auth@beta',
        '@blocknote/react @blocknote/core @blocknote/mantine',
        '@dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities',
        'axios',
        'react-hook-form zod @hookform/resolvers',
        'date-fns'
    ];
    for(const dep of deps) {
        console.log('Installing:', dep);
        execSync(`npm install ${dep}`, { cwd: clientNew, stdio: 'inherit' });
    }
    
    // Re-create the folder structure
    const dirs = [
        "app/(public)/landing","app/(public)/login","app/(public)/register",
        "app/(auth)/dashboard","app/(auth)/create-team","app/(auth)/join-team",
        "app/workspace/[teamId]/kanban","app/workspace/[teamId]/files",
        "app/workspace/[teamId]/vault","app/workspace/[teamId]/submit",
        "components/ui","components/layout","components/workspace/chat",
        "components/workspace/kanban","components/workspace/whiteboard",
        "components/workspace/ai-panel","components/workspace/vault",
        "components/canvas","lib/socket","lib/stores","lib/api",
        "hooks","types"
    ];
    dirs.forEach(d => {
        const fullDir = path.join(clientNew, d.replace(/\//g, path.sep));
        if (!fs.existsSync(fullDir)) {
            fs.mkdirSync(fullDir, {recursive: true});
        }
    });
    
    // Cleanup client_old
    if (fs.existsSync(clientOld)) {
        fs.rmSync(clientOld, { recursive: true, force: true });
    }
    console.log("Client setup successfully fixed.");
} catch (e) {
    console.error('Client fix failed:', e.message);
}
