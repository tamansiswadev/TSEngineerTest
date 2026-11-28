import { LoginForm } from './login-form';

const DEMO = [
  ['andi@tamanhospital.test', 'Doctor'],
  ['sari@tamanhospital.test', 'Nurse'],
  ['budi@tamanhospital.test', 'Nurse'],
  ['rina@tamanhospital.test', 'Registration'],
  ['dimas@tamanhospital.test', 'Pharmacy'],
  ['tono@tamanhospital.test', 'IT'],
];

export default function LoginPage() {
  return (
    <div className="center">
      <div className="narrow">
        <h1>SIMRS TamanHospital</h1>
        <div className="card">
          <LoginForm />
        </div>
        <div className="card muted">
          Demo accounts (password <code>demo1234</code>):
          <ul>
            {DEMO.map(([email, role]) => (
              <li key={email}>
                <code>{email}</code> ({role})
              </li>
            ))}
          </ul>
          Patients use the <a href="/kiosk">self check-in kiosk</a> without logging in.
        </div>
      </div>
    </div>
  );
}
