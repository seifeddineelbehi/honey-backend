const nodemailer = require("nodemailer");
const config = require("../config/DB");

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });
  }

  async sendEmailVerificationCode(email, code) {
    const htmlBody = `
      <center>
        <br>
        <img src="${config.HostBackendUrl}uploads/assets/LogoGat.png" alt="logo Gat" width="200px" height="200px"/>
        <br>
        <h2>Vérification de votre adresse email</h2>
        <br>
        <p>Bienvenue ! Veuillez utiliser le code ci-dessous pour vérifier votre adresse email.</p>
        <h2>Code de vérification :</h2>
        <h1 style="color: #4CAF50; font-size: 32px; letter-spacing: 5px;">${code}</h1>
        <br>
        <p>Ce code expirera dans <strong>15 minutes</strong>.</p>
        <br>
        <p style="color: red;">Ne divulguez à personne le code de vérification que vous avez reçu.</p>
      </center>
    `;

    const mailOptions = {
      from: "seifeddineelbehi@gmail.com",
      to: email,
      subject: "HM BEAUTY - Code de vérification email",
      html: htmlBody,
    };

    return this.transporter.sendMail(mailOptions);
  }

  async sendPasswordResetCode(email, code) {
    const htmlBody = `
      <center>
        <br>
        <img src="${config.HostBackendUrl}uploads/assets/LogoGat.png" alt="logo Gat" width="200px" height="200px"/>
        <br>
        <h2>Pour vous assurer qu'il s'agit de votre propre opération</h2>
        <br>
        <p>L'identité d'authentification du code de réinitialisation du mot de passe est obtenue via l'adresse e-mail.</p>
        <h2>Code de vérification :</h2>
        <h1 style="color: #4CAF50; font-size: 32px; letter-spacing: 5px;">${code}</h1>
        <br>
        <p>Ce code expirera dans 15 minutes.</p>
        <br>
        <p style="color: red;">Ne divulguez à personne le code d'authentification que vous avez reçu.</p>
      </center>
    `;

    const mailOptions = {
      from: "<seifeddineelbehi@gmail.com>",
      to: email,
      subject: "HM BEAUTY - Code de réinitialisation de mot de passe",
      html: htmlBody,
    };

    return this.transporter.sendMail(mailOptions);
  }
}

module.exports = new EmailService();
