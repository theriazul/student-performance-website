# Student Performance Website

A responsive, animated research website for the project **An Explainable Machine Learning-Based Student Academic Performance Prediction and Early Intervention Support System**.

## What's included

- `frontend/`: static website for GitHub Pages (HTML, CSS, JavaScript).
- `backend/`: FastAPI service that loads the trained scikit-learn pipeline and returns predictions.
- `backend/models/`: place the existing `final_svm_model.joblib` file here. The model is not bundled in this ZIP because it is maintained in your existing GitHub repository.

## Important: two separate deployments

GitHub Pages hosts static files only. It cannot run Python or load `.joblib` files. Therefore:

1. Publish the contents of `frontend/` to the root of your new `student-performance-website` GitHub repository and enable GitHub Pages.
2. Deploy `backend/` as a separate Python API service.
3. Copy your existing `final_svm_model.joblib` into `backend/models/` before deploying the API.
4. Put the deployed API URL in `frontend/js/config.js`, commit the change, and let GitHub Pages redeploy.

Until the API is deployed and configured, the website will display the research dashboard, but the live prediction form will show a connection message rather than inventing a result.

## 1. Publish the frontend on GitHub Pages

1. Extract this ZIP on your computer.
2. Open the extracted `student-performance-website/frontend/` folder.
3. Upload **the contents inside `frontend/`** (not the `frontend` folder itself) to the root of your new repository: `theriazul/student-performance-website`.
4. Commit the files.
5. In GitHub, open **Settings → Pages**.
6. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
7. Wait for GitHub Pages to publish the site.

## 2. Prepare the prediction backend

1. Open your existing repository: `theriazul/student-performance-ml`.
2. Download `final_svm_model.joblib`.
3. Copy that file into `backend/models/` in this extracted project. The final path must be:
   `backend/models/final_svm_model.joblib`
4. Deploy the `backend/` folder to a Python hosting service that supports FastAPI or Docker.
5. Set the service's root directory to `backend` if the host asks for one.
6. Use the start command:
   `uvicorn main:app --host 0.0.0.0 --port $PORT`
7. After deployment, test the service's `/health` endpoint. It should return `{"status":"ok","model_loaded":true}`.

The API uses the same input feature names and ranges verified from the project notebook. It does not save submitted form values.

## 3. Connect the website to the API

Edit `frontend/js/config.js` and replace the empty string with the deployed API base URL, for example:

```js
window.APP_CONFIG = {
  API_BASE_URL: "https://YOUR-API-SERVICE-DOMAIN"
};
```

Do not include `/predict` at the end. Commit the updated file to GitHub. Then open the GitHub Pages website and test with fictional/example values.

## Model and research limitations

- Dataset: UCI Student Performance, Portuguese subject; 649 records.
- The model excludes G1, G2 and G3 from inputs to avoid grade leakage.
- The final SVM test metrics reported by the project are: accuracy 0.7231, Below-pass precision 0.2333, recall 0.35, F1 0.28, ROC-AUC 0.6761.
- These results are exploratory and not strong enough for consequential decisions.
- This is a research demonstration, not a tool for student ranking, discipline, admission, rejection, or other high-stakes decisions.
- The source data is from Portuguese secondary schools. It is not validated for Bangladeshi schools or other populations.
- Feature importance is model dependence, not proof of causation.
- Use fictional/example entries for demonstrations. Do not enter student names, IDs, or other identifying information.

## Troubleshooting

- **Website opens but prediction says API is not connected:** check `frontend/js/config.js` and the backend URL.
- **API says model file missing:** verify `backend/models/final_svm_model.joblib` exists in the deployed backend.
- **API returns a model loading error:** the serialized model may require a compatible Python/scikit-learn environment. The requirements pin scikit-learn 1.6.1, NumPy 2.4.6, pandas 2.2.3 and joblib 1.6.0 to match the reported training environment.
- **GitHub Pages shows 404:** confirm `index.html` is in the repository root and Pages is set to `main` / root.
