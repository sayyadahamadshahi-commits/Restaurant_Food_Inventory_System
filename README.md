# 🍽️ Restaurant Food Inventory System (RFIS)

A web-based inventory management system designed to simplify restaurant operations by managing ingredients, stock levels, suppliers, purchase orders, recipes, food costs, and wastage through a centralized platform.

---

## 📌 Project Overview

The **Restaurant Food Inventory System (RFIS)** aims to improve the way restaurants manage their daily inventory operations. Traditional inventory management methods often rely on manual registers and spreadsheets, which can lead to inaccurate stock records, food wastage, over-purchasing, and difficulty tracking expenses.

RFIS provides a centralized digital solution that helps restaurant administrators and kitchen staff monitor inventory, manage suppliers, track stock movements, calculate recipe costs, and maintain better control over food wastage.

## 🎯 Objectives

- Digitize restaurant inventory management.
- Maintain accurate ingredient and stock records.
- Reduce food wastage and unnecessary purchases.
- Simplify supplier and purchase order management.
- Calculate recipe costs and food cost percentages.
- Monitor low-stock and expiry-related alerts.
- Improve inventory tracking and operational efficiency.

## ✨ Key Features

- **Dashboard:** View important inventory statistics and stock summaries.
- **Ingredient Management:** Add, update, search, and manage ingredients.
- **Stock Management:** Track stock quantities, stock movements, and reorder levels.
- **Supplier Management:** Maintain supplier information and records.
- **Purchase Orders:** Create and manage ingredient purchase orders.
- **Recipe Management:** Manage recipes and calculate ingredient costs.
- **Waste Management:** Record spoiled, expired, and wasted ingredients.
- **Inventory Alerts:** Identify low-stock and near-expiry ingredients.
- **Reports:** Review inventory activities and food cost information.
- **Authentication:** Manage user access and roles, where implemented.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| HTML5 | Web page structure |
| CSS3 | Styling and layout |
| JavaScript | Frontend functionality |
| Python | Backend programming |
| Flask | Backend API development |
| MySQL | Relational database |
| Git & GitHub | Version control and project hosting |

## 🏗️ System Architecture

The application follows a client-server architecture.

1. **Frontend:** React provides the user interface and handles user interactions.
2. **Backend:** Python Flask processes requests, performs business logic, and provides REST APIs.
3. **Database:** MySQL stores user information, ingredients, suppliers, purchase orders, recipes, and inventory transactions.

```text
           User
            |
            v
      React Frontend
            |
         REST API
            |
            v
       Flask Backend
            |
       Business Logic
            |
            v
        MySQL Database
```

## 📂 Project Structure

```text
restaurant-food-inventory-system/
│
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
│
├── backend/
│   ├── app.py
│   ├── config.example.py
│   ├── requirements.txt
│   └── ...
│
├── schema.sql
├── .gitignore
└── README.md
```

*Note: The folder structure above is illustrative. Adjust it to match the actual project files.*

## ⚙️ Installation and Setup

### Prerequisites

Install the following software before running the project:

- Python 3.10 or later
- Node.js and npm
- MySQL Server
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
```

Navigate into the project:

```bash
cd restaurant-food-inventory-system
```

### 2. Configure the MySQL Database

1. Start your MySQL server.
2. Open MySQL Workbench or the MySQL command-line client.
3. Create the project database:

```sql
CREATE DATABASE restaurant_inventory;
```

4. Import the database schema:

```bash
mysql -u root -p restaurant_inventory < schema.sql
```

### 3. Configure the Backend

Navigate to the backend folder:

```bash
cd backend
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

Copy the example configuration file:

```bash
copy config.example.py config.py
```

Open `config.py` and enter your local MySQL database credentials.

### 4. Start the Flask Backend

Run the Flask application using the actual entry-point file:

```bash
python app.py
```

The backend will start on the configured local address.

### 5. Start the React Frontend

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Open the local URL displayed in the terminal to access the application.

*Note: The commands and file names should match the final project implementation.*

## 🖥️ Application Screenshots

Add screenshots of your actual application interfaces below.

| Dashboard | Ingredient Management |
|---|---|
| Add dashboard screenshot here | Add ingredient screenshot here |

| Supplier Management | Inventory Reports |
|---|---|
| Add supplier screenshot here | Add reports screenshot here |

## 🚀 Future Enhancements

- Barcode-based ingredient tracking.
- Advanced inventory analytics and forecasting.
- Automated purchase recommendations.
- Integration with restaurant POS systems.
- Email and notification-based stock alerts.
- Multi-branch restaurant inventory management.
- Enhanced multilingual support.

## 🎓 Project Information

**Project Name:** Restaurant Food Inventory System (RFIS)

**Project Type:** Software Engineering Mini Project

**Domain:** Web Development / Inventory Management

**Development Approach:** Client-Server Architecture

## 🌐 Live Demo

[Visit Restaurant Food Inventory System](https://restaurant-food-inve-17r6.bolt.host/)

## 👨‍💻 Author

Developed as a Software Engineering academic mini-project.

## 📄 License

This project is developed for academic and educational purposes. Add an appropriate open-source license if you intend to distribute it publicly.
