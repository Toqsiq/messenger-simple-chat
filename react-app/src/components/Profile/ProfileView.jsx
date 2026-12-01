function ProfileView({ name, bio, onEdit }) {
    return (
        <div className="profile-card">

            <div className="profile-avatar">
                {name ? name[0].toUpperCase() : '?'}
            </div>

            <h2 className="profile-title">{name || 'Без имени'}</h2>


            <div className="profile-divider"></div>

            <p className="profile-bio">{bio || 'Пока нет описания...'}</p>

            <button onClick={onEdit} className="profile-edit-btn">
                Редактировать
            </button>
        </div>
    );
}

export default ProfileView;
