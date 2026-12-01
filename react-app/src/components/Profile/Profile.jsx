import { useState } from 'react';
import ProfileEdit from './ProfileEdit';
import ProfileView from './ProfileView';

function Profile() {
    const [name, setName] = useState(() => localStorage.getItem('profile-name') || '');
    const [bio, setBio] = useState(() => localStorage.getItem('profile-bio') || '');
    const [isEditing, setIsEditing] = useState(() => {
        return !localStorage.getItem('profile-name');
    });

    const handleSave = () => {
        localStorage.setItem('profile-name', name);
        localStorage.setItem('profile-bio', bio);
        setIsEditing(false);
    };

    return (
        <>
            <title>Профиль | Мессенджер</title>
            <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>👤</text></svg>" />

            <div className="profile-container">
                <h1>Мой профиль</h1>

                {isEditing ? (
                    <ProfileEdit
                        name={name}
                        setName={setName}
                        bio={bio}
                        setBio={setBio}
                        handleSave={handleSave}
                    />
                ) : (
                    <ProfileView
                        name={name}
                        bio={bio}
                        onEdit={() => setIsEditing(true)}
                    />
                )}
            </div>
        </>
    );
}

export default Profile;
