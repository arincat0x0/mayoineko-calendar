export function AuthLoading() {
    return (
        <section className="auth-card auth-loading" aria-hidden="true">
            <span className="auth-loading-title" />
            <span className="auth-loading-copy" />
            <span className="auth-loading-field" />
            <span className="auth-loading-field short" />
            <div className="auth-loading-keypad">
                {Array.from({ length: 12 }, (_, index) => (
                    <span className="auth-loading-key" key={index} />
                ))}
            </div>
        </section>
    );
}
