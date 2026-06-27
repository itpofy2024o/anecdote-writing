# Nocative

```bash
1. Atomic wallet (https://atomicwallet.io/) 

2. Guarda wallet (https://guarda.com/)

3. imToken wallet (https://token.im/)

4. MetaMask wallet (https://metamask.io/)

5. MyEtherWallet (https://www.myetherwallet.com/)

6. Infinity wallet (https://infinitywallet.io/)

7. AirGap wallet (https://airgap.it/)

8. Trustee wallet (https://trustee.deals/ru)

9. Edge wallet (https://edge.app/)

10. Cake wallet (https://cakewallet.com/)
```

```bash
SELECT 
    table_schema AS database_name,
    ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS size_in_mb
FROM 
    information_schema.tables
WHERE 
    table_schema = 'your_database_name'
GROUP BY 
    table_schema;
```