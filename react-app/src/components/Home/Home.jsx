import { Link } from 'react-router-dom';
import './Home.css';

function Home() {
    return (
        <>
            <title>Главная | Мессенджер</title>
            <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🏠</text></svg>" />

            <div className="home-container">
                <h2>Добро пожаловать в Мессенджер!</h2>
                <Link to="/chats" className="btn-go-to-chats">
                    Перейти к чатам
                </Link>
            </div>
        </>
    );
}

export default Home;
