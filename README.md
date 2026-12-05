# Our houses

Rent dashboard for house owners. Next.js + TypeScript + Tailwind.

## Test on your computer
    npm install
    npm run dev
Open http://localhost:3000. Data is saved in .data/data.json. With no APP_PIN set, there is no PIN lock locally.
To test the PIN: copy .env.example to .env.local, restart npm run dev.

## Put it live on Vercel
1. Push this folder to GitHub (do not commit .env.local).
2. Vercel: Add New > Project > import the repository.
3. Before deploying, open Settings > Environment Variables and add:  APP_PIN = your 4-digit number.
4. Open Storage > Create Database > Upstash Redis. Create it and connect it to the project.
5. Deploy (or Redeploy). Open the link, enter the PIN.
To change the PIN later: change APP_PIN in Vercel and redeploy.
# rental
