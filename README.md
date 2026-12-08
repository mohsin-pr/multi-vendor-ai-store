# Multi-Vendor AI Store — MERN E-Commerce Platform

A full-stack multi-vendor e-commerce web application built with **MongoDB, Express, React (Vite), and Node.js**, featuring role-based flows for buyers and sellers, AI-assisted product copy generation with smart fallback, live search and category filtering, cart controls, and order status management.

## Key Features
- **Authentication & Roles:** JWT-based registration and login with Buyer and Seller access flows.
- **Seller Store & Product Management:** Create seller stores and publish products with title, description, price, stock, category, and custom image URLs with automatic fallback images.
- **AI Product Copy Generator:** Generate product descriptions and tags from the seller form with a resilient fallback when external AI keys or quotas are unavailable.
- **Storefront Discovery & Cart:** Filter by category, search by title/category/description, adjust quantities (`+` / `-`), remove items, and place orders.
- **Order Tracking:** Buyers can view placed orders while sellers can update fulfillment statuses (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`).

## Tech Stack
- **Frontend:** React, Vite, Axios, Context API
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT
- **AI Integration:** Google Gemini API with smart fallback logic

## Getting Started Locally

### 1. Backend Setup
```bash
cd backend
npm install
